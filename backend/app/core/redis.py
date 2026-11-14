"""Minimal Upstash Redis REST client (httpx). Commands are sent as a JSON array."""
from typing import Any

import httpx

from app.core.config import get_settings


class RedisError(RuntimeError):
    pass


class Redis:
    def __init__(self, url: str, token: str, timeout: float = 5.0):
        self._client = httpx.AsyncClient(
            base_url=url.rstrip("/"),
            headers={"Authorization": f"Bearer {token}"},
            timeout=timeout,
        )

    async def execute(self, *command: Any) -> Any:
        try:
            r = await self._client.post("/", json=[str(c) for c in command])
        except httpx.HTTPError as exc:
            raise RedisError(f"Redis request failed: {type(exc).__name__}") from None
        if r.status_code != 200:
            raise RedisError(f"Redis returned HTTP {r.status_code}")
        data = r.json()
        if "error" in data:
            raise RedisError("Redis command failed")
        return data.get("result")

    async def get(self, key: str) -> str | None:
        return await self.execute("GET", key)

    async def set(self, key: str, value: str, ex: int | None = None) -> None:
        if ex:
            await self.execute("SET", key, value, "EX", ex)
        else:
            await self.execute("SET", key, value)

    async def delete(self, key: str) -> int:
        return await self.execute("DEL", key)

    async def incr(self, key: str) -> int:
        return await self.execute("INCR", key)

    async def incrby(self, key: str, amount: int) -> int:
        return await self.execute("INCRBY", key, amount)

    async def expire(self, key: str, seconds: int) -> int:
        return await self.execute("EXPIRE", key, seconds)

    async def ping(self) -> bool:
        return await self.execute("PING") == "PONG"

    async def aclose(self) -> None:
        await self._client.aclose()


_redis: Redis | None = None


def get_redis() -> Redis:
    global _redis
    if _redis is None:
        s = get_settings()
        if not (s.upstash_redis_rest_url and s.upstash_redis_rest_token):
            raise RuntimeError("UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN are not set")
        _redis = Redis(s.upstash_redis_rest_url, s.upstash_redis_rest_token)
    return _redis
