import hmac
import ipaddress
import uuid
from datetime import datetime, timezone

from fastapi import Depends, Request, Response
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.db import get_session
from app.core.errors import AppError
from app.core.redis import Redis, get_redis
from app.core.security import create_token, decode_token
from app.core.storage import ObjectStore, audio_store, document_store
from app.models import AdvocateProfile, User
from app.services import ratelimit

SESSION_COOKIE = "nl_session"
SERVER_BUCKET = "internal-server"  # not an address: client_ip() returns it for a valid secret with no visitor named


def settings_dep() -> Settings:
    return get_settings()


def redis_dep() -> Redis:
    try:
        return get_redis()
    except RuntimeError:
        raise AppError(503, "service_unavailable", "Service temporarily unavailable. Please try again.") from None


def store_dep() -> ObjectStore:
    """The documents bucket. A dependency so tests can swap in an in-memory fake."""
    try:
        return document_store()
    except RuntimeError:
        raise AppError(503, "service_unavailable", "File storage is temporarily unavailable.") from None


def audio_store_dep() -> ObjectStore:
    """The audio bucket (consultation recordings). Swapped for a fake in tests."""
    try:
        return audio_store()
    except RuntimeError:
        raise AppError(503, "service_unavailable", "File storage is temporarily unavailable.") from None


# A server bucket (no visitor named) gets this many times the normal per-IP allowance: 60/min becomes 600/min.
SERVER_BUCKET_FACTOR = 10


def is_internal(request: Request) -> bool:
    """True when the request carries the shared secret of our own Next.js server (constant-time comparison)."""
    secret = get_settings().internal_api_secret
    sent = request.headers.get("x-internal-secret")
    if not secret or not sent:
        return False
    return hmac.compare_digest(sent.encode(), secret.encode())


def _named_visitor(request: Request) -> str | None:
    """The visitor address the Next.js server reports in X-Client-IP, or None. Only read after is_internal()."""
    raw = (request.headers.get("x-client-ip") or "").strip()
    try:
        return str(ipaddress.ip_address(raw))
    except ValueError:
        return None


def client_ip(request: Request) -> str:
    """Who to rate-limit.

    Our own Next.js server (valid X-Internal-Secret) names the real visitor in X-Client-IP, because on Vercel every
    server-side fetch would otherwise share one address. Without a valid secret that header is ignored, and the
    address is the one our outermost trusted proxy saw: each trusted proxy appends the address it received the
    request from, so with N trusted proxies the client is the Nth entry from the right. Entries further left are
    supplied by the client and can be spoofed, so they are never used.
    """
    if is_internal(request):
        visitor = _named_visitor(request)
        if visitor:
            return visitor
        return SERVER_BUCKET
    peer = request.client.host if request.client else "unknown"
    n = get_settings().trusted_proxy_count
    forwarded = request.headers.get("x-forwarded-for")
    if n == 0 or not forwarded:
        return peer
    hops = [h.strip() for h in forwarded.split(",") if h.strip()]
    return hops[-n] if len(hops) >= n else hops[0] if hops else peer


async def _ip_hit(request: Request, redis: Redis, name: str, limit: int, window_s: int, message: str) -> None:
    ip = client_ip(request)
    if ip == SERVER_BUCKET:
        # The server fetching public data for no one in particular: a separate, generous, Redis-free bucket.
        ratelimit.hit_local(f"{name}:{SERVER_BUCKET}", limit * SERVER_BUCKET_FACTOR, window_s, message)
        return
    await ratelimit.hit(redis, f"rl:{name}:{ip}", limit, window_s, message)


async def auth_ip_limit(request: Request, redis: Redis = Depends(redis_dep)) -> None:
    """Sign-in, signup and OTP routes: 10 requests per minute per IP."""
    await _ip_hit(request, redis, "auth-ip", 10, 60,
                  "Too many attempts. Please wait a minute and try again.")


async def otp_ip_limit(request: Request, redis: Redis = Depends(redis_dep)) -> None:
    """OTP routes also answer "is this number an advocate?", so cap lookups per IP per hour."""
    await _ip_hit(request, redis, "otp-ip", 30, 3600,
                  "Too many code requests from this network. Please try again later.")


async def auth_ip_limit_light(request: Request, redis: Redis = Depends(redis_dep)) -> None:
    """Session check and logout: 120 requests per minute per IP."""
    await _ip_hit(request, redis, "auth-session-ip", 120, 60,
                  "Too many requests. Please wait a minute and try again.")


def set_session_cookie(response: Response, settings: Settings, user: User) -> None:
    ttl = settings.session_ttl_days * 86400
    token = create_token({"sub": str(user.id), "role": user.role, "sv": user.session_version}, ttl)
    response.set_cookie(
        SESSION_COOKIE, token, max_age=ttl, httponly=True, secure=settings.cookie_secure,
        samesite="lax", domain=settings.cookie_domain, path="/",
    )


def clear_session_cookie(response: Response, settings: Settings) -> None:
    response.delete_cookie(
        SESSION_COOKIE, httponly=True, secure=settings.cookie_secure, samesite="lax",
        domain=settings.cookie_domain, path="/",
    )


async def get_current_user(request: Request, db: AsyncSession = Depends(get_session)) -> User:
    unauth = AppError(401, "unauthenticated", "Please sign in to continue.")
    token = request.cookies.get(SESSION_COOKIE)
    claims = decode_token(token) if token else None
    if not claims:
        raise unauth
    try:
        user_id = uuid.UUID(str(claims.get("sub")))
    except ValueError:
        raise unauth from None
    user = await db.get(User, user_id)
    if user is None or claims.get("sv", 0) != user.session_version:
        raise unauth  # a password reset invalidates every session issued before it
    return user


async def require_client(user: User = Depends(get_current_user)) -> User:
    if user.role != "client":
        raise AppError(403, "forbidden", "This is only available to clients.")
    return user


async def require_advocate(user: User = Depends(get_current_user)) -> User:
    if user.role != "advocate":
        raise AppError(403, "forbidden", "This is only available to advocates.")
    return user


async def require_admin(
    user: User = Depends(get_current_user), settings: Settings = Depends(settings_dep)
) -> User:
    # Both must hold: the stored role (set only by Google sign-in) and the email still being allow-listed.
    if user.role != "admin" or not user.email or user.email.lower() not in settings.admin_email_set:
        raise AppError(403, "forbidden", "Admin access is required.")
    return user


async def optional_user(request: Request, db: AsyncSession = Depends(get_session)) -> User | None:
    """The signed-in user if there is a valid session, otherwise None (public routes that personalise)."""
    if not request.cookies.get(SESSION_COOKIE):
        return None
    try:
        return await get_current_user(request, db)
    except AppError:
        return None


async def current_advocate(
    user: User = Depends(require_advocate), db: AsyncSession = Depends(get_session)
) -> tuple[User, AdvocateProfile]:
    profile = (await db.execute(select(AdvocateProfile).where(AdvocateProfile.user_id == user.id))).scalar_one_or_none()
    if profile is None:
        raise AppError(404, "not_found", "Advocate profile not found.")
    return user, profile


def now_dep() -> datetime:
    """The current time. A dependency so tests can pin it."""
    return datetime.now(timezone.utc)


async def public_ip_limit(request: Request, redis: Redis = Depends(redis_dep)) -> None:
    """Public directory routes: 60 requests per minute per IP."""
    await _ip_hit(request, redis, "public-ip", 60, 60,
                  "Too many requests. Please wait a minute and try again.")


async def booking_ip_limit(request: Request, redis: Redis = Depends(redis_dep)) -> None:
    """Creating bookings: 10 per hour per IP."""
    await _ip_hit(request, redis, "booking-ip", 10, 3600,
                  "Too many booking requests from this network. Please try again later.")


def parse_id(raw: str) -> uuid.UUID:
    """Path ids are UUIDs; anything else is simply not found."""
    try:
        return uuid.UUID(raw)
    except ValueError:
        raise AppError(404, "not_found", "Not found.") from None
