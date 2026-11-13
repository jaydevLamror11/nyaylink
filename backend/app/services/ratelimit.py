"""Fixed-window rate limiting on Upstash Redis. Fails closed: if Redis is down the request is refused."""
import time

from app.core.errors import AppError
from app.core.redis import Redis, RedisError


async def hit(redis: Redis, key: str, limit: int, window_s: int, message: str = "Too many requests. Please try again later.") -> None:
    try:
        count = await redis.incr(key)
        if count == 1:
            await redis.expire(key, window_s)
    except RedisError:
        raise AppError(503, "service_unavailable", "Service temporarily unavailable. Please try again.") from None
    if count > limit:
        raise AppError(429, "rate_limited", message)


_local: dict[str, tuple[float, int]] = {}


def hit_local(key: str, limit: int, window_s: int, message: str = "Too many requests. Please try again later.") -> None:
    """Fixed-window limit kept in this process's memory: no Redis command at all.

    Used for the shared server bucket (the Next.js server fetching cached public data, no visitor named). It is a
    flood guard, so a per-process count is enough; with several workers the effective ceiling is limit x workers.
    """
    now = time.monotonic()
    if len(_local) > 1000:
        for k in [k for k, (start, _) in _local.items() if now - start >= window_s]:
            del _local[k]
    start, count = _local.get(key, (now, 0))
    if now - start >= window_s:
        start, count = now, 0
    count += 1
    _local[key] = (start, count)
    if count > limit:
        raise AppError(429, "rate_limited", message)
