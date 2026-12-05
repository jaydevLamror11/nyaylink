"""User and advocate account creation and lookup."""
import datetime as dt
import re
import secrets

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import AppError
from app.core.security import hash_password, verify_password
from app.models import AdvocateProfile, User
from app.schemas.auth import AdvocateDetailsBase, AdvocateSignup

# Used to keep login timing similar whether or not the email exists.
_DUMMY_HASH = hash_password("not-a-real-password-1")

INVALID_LOGIN = AppError(401, "invalid_credentials", "Invalid email or password")


def slugify(*parts: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", " ".join(parts).lower()).strip("-")[:120] or "advocate"


async def get_user_by_phone(db: AsyncSession, phone: str) -> User | None:
    return (await db.execute(select(User).where(User.phone == phone))).scalar_one_or_none()


async def get_user_by_email(db: AsyncSession, email: str) -> User | None:
    return (await db.execute(select(User).where(User.email == email.lower()))).scalar_one_or_none()


async def get_profile(db: AsyncSession, user_id) -> AdvocateProfile | None:
    return (await db.execute(select(AdvocateProfile).where(AdvocateProfile.user_id == user_id))).scalar_one_or_none()


async def create_client(db: AsyncSession, name: str, phone: str | None, language: str | None,
                        email: str | None = None, google_sub: str | None = None) -> User:
    user = User(role="client", full_name=name, phone=phone, email=email, preferred_language=language,
                google_sub=google_sub)
    db.add(user)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise AppError(409, "phone_taken", "An account already exists for this mobile number.") from None
    return user


async def _unique_slug(db: AsyncSession, name: str, city: str) -> str:
    base = slugify(name, city)
    candidate = base
    for _ in range(6):
        taken = (await db.execute(select(AdvocateProfile.id).where(AdvocateProfile.slug == candidate))).first()
        if not taken:
            return candidate
        candidate = f"{base}-{secrets.token_hex(2)}"
    return f"{base}-{secrets.token_hex(4)}"


async def create_advocate(
    db: AsyncSession,
    data: AdvocateDetailsBase,
    *,
    email_override: str | None = None,
    password: str | None = None,
    google_sub: str | None = None,
) -> tuple[User, AdvocateProfile]:
    email = (email_override if email_override is not None else getattr(data, "email")).lower()
    phone = getattr(data, "phone", None)
    raw_password = password if password is not None else getattr(data, "password", None)
    if await get_user_by_email(db, email):
        raise AppError(409, "email_taken", "An advocate account already exists for this email. Please sign in.")
    if phone is not None and await get_user_by_phone(db, phone):
        raise AppError(409, "phone_taken", "An account already exists for this mobile number.")

    user = User(
        role="advocate", full_name=data.name, phone=phone, email=email,
        password_hash=hash_password(raw_password) if raw_password else None,
        google_sub=google_sub,
        preferred_language=data.languages[0],
    )
    db.add(user)
    await db.flush()
    db.add(AdvocateProfile(
        user_id=user.id,
        slug=await _unique_slug(db, data.name, data.city),
        enrollment_no=data.enrollment_number.upper(),
        bar_council_state=data.bar_council,
        enrollment_year=data.enrollment_year,
        verification_status="pending",
        years_experience=max(0, dt.date.today().year - data.enrollment_year),
        city=data.city,
        state=data.state,
        specialisations=data.practice_areas,
        languages=data.languages,
        consult_fee_inr=data.fee_inr,
        consult_modes=data.modes,
    ))
    try:
        await db.commit()
    except IntegrityError as exc:
        await db.rollback()
        text = str(exc.orig)
        if "email" in text:
            raise AppError(409, "email_taken", "An advocate account already exists for this email. Please sign in.") from None
        if "phone" in text:
            raise AppError(409, "phone_taken", "An account already exists for this mobile number.") from None
        raise AppError(409, "conflict", "Please try again.") from None
    profile = await get_profile(db, user.id)
    assert profile is not None
    return user, profile


async def authenticate_advocate(db: AsyncSession, email: str, password: str) -> User:
    user = await get_user_by_email(db, email)
    if user is None or user.role != "advocate" or not user.password_hash:
        verify_password(_DUMMY_HASH, password)
        raise INVALID_LOGIN
    if not verify_password(user.password_hash, password):
        raise INVALID_LOGIN
    return user


async def google_sign_in(db: AsyncSession, identity, admin_emails: frozenset[str]) -> User | None:
    """Find an existing user (or create an allow-listed admin) for a verified Google identity.

    Returns None when onboarding is required so no account is created before profile completion.
    Emails in ADMIN_EMAILS become role='admin' (never promoting existing advocates).
    """
    is_admin_email = identity.email in admin_emails
    user = (await db.execute(select(User).where(User.google_sub == identity.sub))).scalar_one_or_none()
    if user is None:
        user = await get_user_by_email(db, identity.email)
        if user is not None:
            if user.google_sub:  # this email is already tied to a different Google account: never re-link it
                raise AppError(401, "invalid_google_token", "Google sign-in could not be verified.")
            user.google_sub = identity.sub  # Google verified this email
    if user is None:
        if not is_admin_email:
            return None
        user = User(role="admin", full_name=identity.name, email=identity.email, google_sub=identity.sub)
        db.add(user)
    elif is_admin_email and user.role == "client":
        user.role = "admin"
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise AppError(409, "conflict", "Please try again.") from None
    return user
