"""Upstash stores only counters/cooldowns, never conversation content or raw identifiers."""
import hashlib
import json
import math
import time
from datetime import datetime
from zoneinfo import ZoneInfo

from app.core.redis import Redis


def fingerprint(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def day_key() -> str:
    return datetime.now(ZoneInfo("Asia/Kolkata")).strftime("%Y-%m-%d")


class AIState:
    def __init__(self, redis: Redis):
        self.redis = redis

    async def read(self, key: str):
        raw = await self.redis.get("ai:v1:" + key)
        return json.loads(raw) if raw else None

    async def write(self, key: str, value, ttl: int):
        await self.redis.set("ai:v1:" + key, json.dumps(value), ex=ttl)

    async def count(self, key: str, amount: int = 1, ttl: int = 86400) -> int:
        key = "ai:v1:" + key
        count = await self.redis.incrby(key, amount)
        if count == amount:
            await self.redis.expire(key, ttl)
        return count

    async def cooling(self, candidate) -> bool:
        if candidate.provider == "sarvam" and await self.exhausted():
            return True
        value = await self.read("cooldown:" + candidate.key)
        return bool(value and value["until"] > time.time())

    async def exhausted(self) -> bool:
        value = await self.read("sarvam-exhausted")
        return bool(value and value["until"] > time.time())

    async def failure(self, candidate, error):
        previous = await self.read("cooldown:" + candidate.key) or {}
        failures = min(5, previous.get("failures", 0) + 1)
        seconds = error.retry_after if error.retry_after is not None else min(900, 60 * 2 ** (failures - 1))
        if error.exhausted:
            await self.write("sarvam-exhausted", {"until": time.time() + 86400}, 86400)
            seconds = 86400
        # Auth/bad-config errors also cool down rather than repeatedly burning failed requests.
        await self.write("cooldown:" + candidate.key,
                         {"until": time.time() + seconds, "failures": failures, "status": error.status},
                         max(3600, math.ceil(seconds)))

    async def success(self, candidate):
        await self.redis.delete("ai:v1:cooldown:" + candidate.key)

    async def reset_sarvam(self, candidates):
        await self.redis.delete("ai:v1:sarvam-exhausted")
        for c in candidates:
            if c.provider == "sarvam":
                await self.redis.delete("ai:v1:cooldown:" + c.key)

    async def status(self, candidates):
        exhausted = await self.exhausted()
        flag = await self.read("sarvam-exhausted") or {}
        result = []
        for c in candidates:
            cooldown = await self.read("cooldown:" + c.key) or {}
            until = max(cooldown.get("until", 0), flag.get("until", 0) if c.provider == "sarvam" else 0)
            result.append({"service": c.service, "provider": c.provider, "model": c.model,
                           "enabled": c.enabled, "cooldownSeconds": max(0, math.ceil(until - time.time())),
                           "requestsToday": await self.read(f"requests:{day_key()}:{c.key}") or 0,
                           "sarvamExhausted": exhausted if c.provider == "sarvam" else False})
        return {"providers": result, "sarvamExhausted": exhausted}
