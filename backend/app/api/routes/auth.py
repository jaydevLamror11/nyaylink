import hashlib

from fastapi import APIRouter, Depends, Request, Response
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import (
    auth_ip_limit, auth_ip_limit_light, clear_session_cookie, get_current_user, redis_dep, set_session_cookie, settings_dep,
)
from app.core.config import Settings
from app.core.db import get_session
from app.core.errors import AppError
from app.core.redis import Redis
from app.models import User
from app.schemas.auth import (
    AdvocateSignup, ClientSignup, GoogleLogin, LoginRequest, OtpRequest, OtpSent, OtpVerify, SessionOut,
)
from app.services import accounts, google, otp, ratelimit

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


@router.post("/otp/request")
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


@router.post("/otp/verify")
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


@router.post("/google")
async def google_login(
    body: GoogleLogin,
    response: Response,
    settings: Settings = Depends(settings_dep),
    db: AsyncSession = Depends(get_session),
) -> dict:
    if not settings.google_oauth_client_id:
        raise AppError(501, "google_not_configured", "Google sign-in is not available yet.")
    identity = await google.verify_id_token(body.id_token, settings.google_oauth_client_id)

    user = (await db.execute(select(User).where(User.google_sub == identity.sub))).scalar_one_or_none()
    if user is None:
        user = await accounts.get_user_by_email(db, identity.email)
        if user is not None:
            user.google_sub = identity.sub  # link: Google verified this email
            await db.commit()
    if user is None:
        if body.role != "client":
            raise AppError(404, "account_not_found", "No account found. Please sign up first.")
        user = await accounts.create_client(db, identity.name, None, None, email=identity.email, google_sub=identity.sub)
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
