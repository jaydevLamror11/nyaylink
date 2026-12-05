import hashlib
import json
import logging
import secrets
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, Request, Response
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import (
    auth_ip_limit, auth_ip_limit_light, clear_session_cookie, otp_ip_limit, get_current_user, redis_dep, set_session_cookie, settings_dep,
)
from app.core.config import Settings
from app.core.db import get_session
from app.core.errors import AppError
from app.core.redis import Redis
from app.core.security import hash_password
from app.models import PasswordResetToken, User
from app.schemas.auth import (
    AdvocateSignup, ClientSignup, ForgotPassword, GoogleAdvocateComplete, GoogleClientComplete, GoogleLinkPhone,
    GoogleLogin, ResetPassword, LoginRequest, OtpRequest, OtpSent, OtpVerify, SessionOut,
)
from app.services import accounts, google, otp, ratelimit
from app.services.email import get_email_provider

RESET_TTL = timedelta(minutes=30)
GOOGLE_ONBOARD_TTL = 900  # 15 minutes
# Written through uvicorn's logger so the development link shows up in the server console.
console = logging.getLogger("uvicorn.error")

# Strict limit (10/min per IP) on everything that takes credentials or sends codes.
router = APIRouter(prefix="/auth", tags=["auth"], dependencies=[Depends(auth_ip_limit)])
# Session checks and logout run on every page load, so they get a generous limit instead.
light = APIRouter(prefix="/auth", tags=["auth"], dependencies=[Depends(auth_ip_limit_light)])


async def session_out(db: AsyncSession, user: User) -> SessionOut:
    status = None
    if user.role == "advocate":
        profile = await accounts.get_profile(db, user.id)
        status = profile.verification_status if profile else None
    return SessionOut(role=user.role, user_id=str(user.id), name=user.full_name, verification_status=status)


def _json(model) -> dict:
    return model.model_dump(by_alias=True, exclude_none=True)


@router.post("/otp/request", dependencies=[Depends(otp_ip_limit)])
async def otp_request(
    body: OtpRequest,
    redis: Redis = Depends(redis_dep),
    settings: Settings = Depends(settings_dep),
    db: AsyncSession = Depends(get_session),
) -> dict:
    if body.role == "advocate":
        user = await accounts.get_user_by_phone(db, body.phone)
        if user is None or user.role != "advocate":
            raise AppError(404, "advocate_not_found", "No advocate account found for this number.")
    await otp.request_code(redis, settings, body.phone)
    return _json(OtpSent())


@router.post("/otp/verify", dependencies=[Depends(otp_ip_limit)])
async def otp_verify(
    body: OtpVerify,
    response: Response,
    redis: Redis = Depends(redis_dep),
    settings: Settings = Depends(settings_dep),
    db: AsyncSession = Depends(get_session),
) -> dict:
    user = await accounts.get_user_by_phone(db, body.phone)
    if body.role == "advocate" and (user is None or user.role != "advocate"):
        raise AppError(404, "advocate_not_found", "No advocate account found for this number.")

    await otp.check_code(redis, settings, body.phone, body.code)

    if user is not None and user.role != body.role:
        raise AppError(409, "phone_taken", "This number belongs to an advocate account. Please sign in as an advocate.")
    if user is None:
        if not body.full_name:
            # Verified, but no account yet: the client can now call POST /auth/signup/client.
            await otp.mark_verified(redis, body.phone)
            return {"verified": True, "session": None}
        user = await accounts.create_client(db, body.full_name, body.phone, body.preferred_language)

    set_session_cookie(response, settings, user)
    return {"verified": True, "session": _json(await session_out(db, user))}


@router.post("/signup/client", status_code=201)
async def signup_client(
    body: ClientSignup,
    response: Response,
    redis: Redis = Depends(redis_dep),
    settings: Settings = Depends(settings_dep),
    db: AsyncSession = Depends(get_session),
) -> dict:
    if not await otp.consume_verified(redis, body.phone):
        raise AppError(403, "phone_unverified", "Please verify your mobile number first.")
    user = await accounts.get_user_by_phone(db, body.phone)
    if user is not None and user.role != "client":
        raise AppError(409, "phone_taken", "An account already exists for this mobile number.")
    if user is None:
        user = await accounts.create_client(db, body.name, body.phone, body.language)
    set_session_cookie(response, settings, user)
    return _json(await session_out(db, user))


@router.post("/signup/advocate", status_code=201)
async def signup_advocate(
    body: AdvocateSignup,
    response: Response,
    settings: Settings = Depends(settings_dep),
    db: AsyncSession = Depends(get_session),
) -> dict:
    user, _ = await accounts.create_advocate(db, body)
    set_session_cookie(response, settings, user)
    return _json(await session_out(db, user))


@router.post("/login")
async def login(
    body: LoginRequest,
    response: Response,
    redis: Redis = Depends(redis_dep),
    settings: Settings = Depends(settings_dep),
    db: AsyncSession = Depends(get_session),
) -> dict:
    email = body.email.lower()
    key = "rl:login:" + hashlib.sha256(email.encode()).hexdigest()[:32]
    await ratelimit.hit(redis, key, 10, 900, "Too many sign-in attempts. Please try again in 15 minutes.")
    user = await accounts.authenticate_advocate(db, email, body.password)
    set_session_cookie(response, settings, user)
    return _json(await session_out(db, user))


def _token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


@router.post("/password/forgot")
async def password_forgot(
    body: ForgotPassword,
    redis: Redis = Depends(redis_dep),
    settings: Settings = Depends(settings_dep),
    db: AsyncSession = Depends(get_session),
) -> dict:
    """Always answers 200 so the response never reveals whether an email has an account."""
    provider = get_email_provider(settings)
    if provider is None and settings.is_production:
        raise AppError(
            503, "email_unavailable",
            "Password reset by email isn't available yet. Sign in with Google or contact support.",
        )
    email = body.email.lower()
    key = "rl:forgot:" + hashlib.sha256(email.encode()).hexdigest()[:32]
    try:
        await ratelimit.hit(redis, key, 3, 3600, "Too many reset requests.")
    except AppError as exc:
        if exc.status_code != 429:
            raise
        return {"sent": True}  # over the per-address limit: stay silent, send nothing
    user = await accounts.get_user_by_email(db, email)
    if user is None or user.role != "advocate" or not user.password_hash:
        return {"sent": True}
    token = secrets.token_urlsafe(32)
    db.add(PasswordResetToken(user_id=user.id, token_hash=_token_hash(token), expires_at=datetime.now(timezone.utc) + RESET_TTL))
    await db.commit()
    link = f"{settings.primary_origin}/reset-password?token={token}"
    if provider is not None:
        await provider.send_password_reset(email, link)
    else:
        console.warning("DEV ONLY - password reset link (not sent by email): %s", link)
    return {"sent": True}


@router.post("/password/reset")
async def password_reset(body: ResetPassword, db: AsyncSession = Depends(get_session)) -> dict:
    invalid = AppError(400, "invalid_token", "This reset link is invalid or has expired. Please request a new one.")
    now = datetime.now(timezone.utc)
    row = (await db.execute(
        select(PasswordResetToken).where(PasswordResetToken.token_hash == _token_hash(body.token)).with_for_update()
    )).scalar_one_or_none()
    if row is None or row.used_at is not None or row.expires_at <= now:
        raise invalid
    user = await db.get(User, row.user_id)
    if user is None or user.role != "advocate":
        raise invalid
    user.password_hash = hash_password(body.new_password)
    user.session_version += 1  # signs out every existing session
    # This link and any other outstanding ones for the user are now spent.
    await db.execute(
        update(PasswordResetToken)
        .where(PasswordResetToken.user_id == user.id, PasswordResetToken.used_at.is_(None))
        .values(used_at=now)
    )
    await db.commit()
    return {"reset": True}


def _onboard_key(token: str) -> str:
    return "google_onboard:" + _token_hash(token)


async def _load_onboarding(redis: Redis, token: str, expected_role: str) -> dict:
    expired = AppError(400, "onboarding_expired", "Your Google sign-up session has expired. Please continue with Google again.")
    raw = await redis.get(_onboard_key(token))
    if not raw:
        raise expired
    try:
        data = json.loads(raw)
    except (ValueError, TypeError):
        raise expired from None
    if data.get("role") != expected_role or not data.get("sub") or not data.get("email"):
        raise expired
    return data


@router.post("/google")
async def google_login(
    body: GoogleLogin,
    response: Response,
    redis: Redis = Depends(redis_dep),
    settings: Settings = Depends(settings_dep),
    db: AsyncSession = Depends(get_session),
) -> dict:
    if not settings.google_oauth_client_id:
        raise AppError(501, "google_not_configured", "Google sign-in is not available yet.")
    identity = await google.verify_id_token(body.id_token, settings.google_oauth_client_id)
    user = await accounts.google_sign_in(db, identity, settings.admin_email_set)
    if user is None:
        token = secrets.token_urlsafe(32)
        payload = json.dumps({"sub": identity.sub, "email": identity.email, "name": identity.name, "role": body.role})
        await redis.set(_onboard_key(token), payload, ex=GOOGLE_ONBOARD_TTL)
        return {
            "status": "onboarding_required",
            "onboarding": {
                "token": token,
                "role": body.role,
                "email": identity.email,
                "name": identity.name,
                "expiresInSeconds": GOOGLE_ONBOARD_TTL,
            },
        }
    set_session_cookie(response, settings, user)
    return {"status": "signed_in", **_json(await session_out(db, user))}


@router.post("/google/complete/client", status_code=201)
async def google_complete_client(
    body: GoogleClientComplete,
    response: Response,
    redis: Redis = Depends(redis_dep),
    settings: Settings = Depends(settings_dep),
    db: AsyncSession = Depends(get_session),
) -> dict:
    payload = await _load_onboarding(redis, body.onboarding_token, "client")
    if await accounts.get_user_by_email(db, payload["email"]):
        raise AppError(409, "email_taken", "An account already exists for this email. Please sign in.")
    if await redis.delete(_onboard_key(body.onboarding_token)) != 1:
        raise AppError(400, "onboarding_expired", "Your Google sign-up session has expired. Please continue with Google again.")
    user = await accounts.create_client(
        db, body.name, None, body.language,
        email=payload["email"], google_sub=payload["sub"],
    )
    set_session_cookie(response, settings, user)
    return _json(await session_out(db, user))


@router.post("/google/complete/advocate", status_code=201)
async def google_complete_advocate(
    body: GoogleAdvocateComplete,
    response: Response,
    redis: Redis = Depends(redis_dep),
    settings: Settings = Depends(settings_dep),
    db: AsyncSession = Depends(get_session),
) -> dict:
    payload = await _load_onboarding(redis, body.onboarding_token, "advocate")
    if await accounts.get_user_by_email(db, payload["email"]):
        raise AppError(409, "email_taken", "An advocate account already exists for this email. Please sign in.")
    if await redis.delete(_onboard_key(body.onboarding_token)) != 1:
        raise AppError(400, "onboarding_expired", "Your Google sign-up session has expired. Please continue with Google again.")
    user, _ = await accounts.create_advocate(
        db, body, email_override=payload["email"], password=None, google_sub=payload["sub"],
    )
    set_session_cookie(response, settings, user)
    return _json(await session_out(db, user))


@router.post("/google/link-phone", dependencies=[Depends(otp_ip_limit)])
async def google_link_phone(
    body: GoogleLinkPhone,
    response: Response,
    redis: Redis = Depends(redis_dep),
    settings: Settings = Depends(settings_dep),
    db: AsyncSession = Depends(get_session),
) -> dict:
    """Verified recovery path for existing phone-only accounts to link a Google identity."""
    if not settings.google_oauth_client_id:
        raise AppError(501, "google_not_configured", "Google sign-in is not available yet.")
    user = await accounts.get_user_by_phone(db, body.phone)
    if user is None:
        raise AppError(404, "account_not_found", "No account found. Please sign up first.")
    await otp.check_code(redis, settings, body.phone, body.code)
    identity = await google.verify_id_token(body.id_token, settings.google_oauth_client_id)
    if user.google_sub and user.google_sub != identity.sub:
        raise AppError(401, "invalid_google_token", "Google sign-in could not be verified.")
    other_sub = (await db.execute(select(User).where(User.google_sub == identity.sub))).scalar_one_or_none()
    if other_sub is not None and other_sub.id != user.id:
        raise AppError(409, "conflict", "This Google account is already linked to another account.")
    other_email = await accounts.get_user_by_email(db, identity.email)
    if other_email is not None and other_email.id != user.id:
        raise AppError(409, "email_taken", "An account already exists for this email. Please sign in.")
    user.google_sub = identity.sub
    if not user.email:
        user.email = identity.email
    await db.commit()
    set_session_cookie(response, settings, user)
    return _json(await session_out(db, user))


@light.post("/logout", status_code=204)
async def logout(response: Response, settings: Settings = Depends(settings_dep)) -> Response:
    clear_session_cookie(response, settings)
    response.status_code = 204
    return response


@light.get("/session")
async def get_session_info(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_session)) -> dict:
    return _json(await session_out(db, user))
