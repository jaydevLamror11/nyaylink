from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import parse_id, require_admin
from app.core.db import get_session
from app.core.errors import AppError
from app.models import AdvocateProfile, User
from app.models.enums import VERIFICATION_STATUSES
from app.schemas.me import AdminAdvocateOut, RejectIn

router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(require_admin)])


def _out(profile: AdvocateProfile, user: User) -> AdminAdvocateOut:
    return AdminAdvocateOut(
        id=str(profile.id), user_id=str(user.id), name=user.full_name, email=user.email, phone=user.phone,
        city=profile.city, bar_council=profile.bar_council_state, enrollment_number=profile.enrollment_no,
        enrollment_year=profile.enrollment_year, practice_areas=profile.specialisations, languages=profile.languages,
        verification_status=profile.verification_status, rejection_reason=profile.rejection_reason,
        created_at=profile.created_at,
    )


async def _get(db: AsyncSession, raw_id: str) -> tuple[AdvocateProfile, User]:
    row = (await db.execute(
        select(AdvocateProfile, User).join(User, User.id == AdvocateProfile.user_id).where(AdvocateProfile.id == parse_id(raw_id))
    )).first()
    if row is None:
        raise AppError(404, "not_found", "Advocate not found.")
    return row


@router.get("/advocates", response_model=list[AdminAdvocateOut], response_model_exclude_none=True)
async def list_advocates(status: str | None = None, db: AsyncSession = Depends(get_session)):
    if status is not None and status not in VERIFICATION_STATUSES:
        raise AppError(422, "validation_error", "Please check these fields: status.")
    stmt = select(AdvocateProfile, User).join(User, User.id == AdvocateProfile.user_id)
    if status:
        stmt = stmt.where(AdvocateProfile.verification_status == status)
    rows = (await db.execute(stmt.order_by(AdvocateProfile.created_at, AdvocateProfile.id))).all()
    return [_out(p, u) for p, u in rows]


@router.post("/advocates/{advocate_id}/verify", response_model=AdminAdvocateOut, response_model_exclude_none=True)
async def verify(advocate_id: str, db: AsyncSession = Depends(get_session)):
    profile, user = await _get(db, advocate_id)
    profile.verification_status = "verified"
    profile.rejection_reason = None
    await db.commit()
    return _out(profile, user)


@router.post("/advocates/{advocate_id}/reject", response_model=AdminAdvocateOut, response_model_exclude_none=True)
async def reject(advocate_id: str, body: RejectIn, db: AsyncSession = Depends(get_session)):
    profile, user = await _get(db, advocate_id)
    profile.verification_status = "rejected"
    profile.rejection_reason = body.reason
    await db.commit()
    return _out(profile, user)
