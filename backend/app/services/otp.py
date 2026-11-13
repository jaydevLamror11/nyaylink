"""One-time codes in Upstash Redis. Codes are stored as HMAC hashes, never in plain text."""
import hashlib
import hmac
import secrets

from app.core.config import Settings
from app.core.errors import AppError
from app.core.redis import Redis, RedisError
from app.services import ratelimit
from app.services.sms import get_sms_provider

CODE_TTL_S = 300
VERIFIED_TTL_S = 600
MAX_REQUESTS_PER_HOUR = 5
MAX_VERIFY_ATTEMPTS = 5


def _code_key(phone: str) -> str:
    return f"otp:code:{phone}"


def _attempts_key(phone: str) -> str:
    return f"otp:attempts:{phone}"


def _verified_key(phone: str) -> str:
    return f"otp:verified:{phone}"


def _hash(settings: Settings, phone: str, code: str) -> str:
    pepper = settings.jwt_secret
    if not pepper:
        raise RuntimeError("JWT_SECRET is not set")
    return hmac.new(pepper.encode(), f"{phone}:{code}".encode(), hashlib.sha256).hexdigest()


def _unavailable() -> AppError:
    return AppError(503, "service_unavailable", "Service temporarily unavailable. Please try again.")


async def request_code(redis: Redis, settings: Settings, phone: str) -> None:
    provider = None if settings.otp_demo_mode else get_sms_provider(settings)
    if not settings.otp_demo_mode and provider is None:
        raise AppError(503, "sms_unavailable", "SMS sign-in is not available yet.")

    await ratelimit.hit(
        redis, f"rl:otp-request:{phone}", MAX_REQUESTS_PER_HOUR, 3600,
        "Too many codes requested for this number. Please try again in an hour.",
    )
    code = settings.otp_demo_code if settings.otp_demo_mode else f"{secrets.randbelow(10**6):06d}"
    try:
        await redis.set(_code_key(phone), _hash(settings, phone, code), ex=CODE_TTL_S)
        await redis.delete(_attempts_key(phone))
    except RedisError:
        raise _unavailable() from None
    if provider is not None:
        await provider.send_otp(phone, code)


async def check_code(redis: Redis, settings: Settings, phone: str, code: str) -> None:
    """Raise AppError unless `code` is the live code for `phone`. Consumes the code on success."""
    try:
        stored = await redis.get(_code_key(phone))
        if stored is None:
            raise AppError(400, "otp_not_requested", "Please request a new code.")
        attempts = await redis.incr(_attempts_key(phone))
        if attempts == 1:
            await redis.expire(_attempts_key(phone), CODE_TTL_S)
        if attempts > MAX_VERIFY_ATTEMPTS:
            await redis.delete(_code_key(phone))
            raise AppError(429, "otp_attempts_exceeded", "Too many incorrect attempts. Please request a new code.")
        if not hmac.compare_digest(stored, _hash(settings, phone, code)):
            if attempts >= MAX_VERIFY_ATTEMPTS:
                await redis.delete(_code_key(phone))
                raise AppError(429, "otp_attempts_exceeded", "Too many incorrect attempts. Please request a new code.")
            raise AppError(400, "otp_invalid", "That code is not correct. Please check and try again.")
        await redis.delete(_code_key(phone))
        await redis.delete(_attempts_key(phone))
    except RedisError:
        raise _unavailable() from None


async def mark_verified(redis: Redis, phone: str) -> None:
    """Remember for 10 minutes that this phone passed OTP, so POST /auth/signup/client can follow."""
    try:
        await redis.set(_verified_key(phone), "1", ex=VERIFIED_TTL_S)
    except RedisError:
        raise _unavailable() from None


async def consume_verified(redis: Redis, phone: str) -> bool:
    try:
        ok = await redis.get(_verified_key(phone)) is not None
        if ok:
            await redis.delete(_verified_key(phone))
        return ok
    except RedisError:
        raise _unavailable() from None
