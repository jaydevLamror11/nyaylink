"""Fixed-window rate limiting on Upstash Redis. Fails closed: if Redis is down the request is refused."""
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
