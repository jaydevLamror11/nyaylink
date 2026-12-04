import datetime as dt
import re
from datetime import datetime

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import now_dep, parse_id, public_ip_limit
from app.core.constants import LANGUAGE_CODES
from app.core.db import get_session
from app.core.errors import AppError
from app.models import AdvocateProfile, User
from app.models.enums import CATEGORIES, CONSULT_MODES
from app.schemas.lawyers import LawyerOut, SlotDay, SlotDaysOut, SlotsOut, lawyer_out
from app.services import availability, matching

PAGE_SIZE = 12

router = APIRouter(prefix="/lawyers", tags=["lawyers"], dependencies=[Depends(public_ip_limit)])


def _bad(field: str) -> AppError:
    return AppError(422, "validation_error", f"Please check these fields: {field}.")


def _verified_pair():
    return select(AdvocateProfile, User).join(User, User.id == AdvocateProfile.user_id).where(
        AdvocateProfile.verification_status == "verified"
    )


@router.get("", response_model=list[LawyerOut], response_model_exclude_none=True)
async def list_lawyers(
    response: Response,
    category: str | None = None,
    practice_area: str | None = Query(None, alias="practiceArea"),  # types.ts LawyerFilters name
    lang: str | None = None,
    language: str | None = None,
    city: str | None = Query(None, max_length=120),
    state: str | None = Query(None, max_length=120),
    rank: bool = False,
    mode: str | None = None,
    max_fee: int | None = Query(None, alias="maxFee", ge=0),
    max_fee_inr: int | None = Query(None, alias="maxFeeInr", ge=0),
    query: str | None = Query(None, max_length=80),
    page: int = Query(1, ge=1, le=10000),
    db: AsyncSession = Depends(get_session),
    now: datetime = Depends(now_dep),
):
    category = category or practice_area
    lang = lang or language
    max_fee = max_fee if max_fee is not None else max_fee_inr
    if category and category not in CATEGORIES:
        raise _bad("category")
    if lang and lang not in LANGUAGE_CODES:
        raise _bad("lang")
    if mode and mode not in CONSULT_MODES:
        raise _bad("mode")
    city = " ".join(city.split()) if city else None

    # The AI handoff keeps city, category and language as preferences. In manual searches they restrict the list.
    stmt = _verified_pair()
    if not rank:
        if category:
            stmt = stmt.where(AdvocateProfile.specialisations.contains([category]))
        if lang:
            stmt = stmt.where(AdvocateProfile.languages.contains([lang]))
        if city:
            stored_city = func.trim(func.regexp_replace(AdvocateProfile.city, r"\s+", " ", "g"))
            stmt = stmt.where(func.lower(stored_city) == city.lower())
    if mode:
        stmt = stmt.where(AdvocateProfile.consult_modes.contains([mode]))
    if max_fee is not None:
        stmt = stmt.where(AdvocateProfile.consult_fee_inr <= max_fee)
    if query and query.strip():
        like = "%" + re.sub(r"([\\%_])", r"\\\1", query.strip()) + "%"
        stmt = stmt.where(User.full_name.ilike(like, escape="\\"))

    state = state.strip() if state else None
    need = matching.Need(category=category, language=lang, city=city, state=state)
    response.headers["X-Page"] = str(page)
    response.headers["X-Page-Size"] = str(PAGE_SIZE)

    if not rank or not need.active:
        total = (await db.execute(select(func.count()).select_from(stmt.subquery()))).scalar_one()
        rows = (await db.execute(
            stmt.order_by(AdvocateProfile.created_at.desc(), AdvocateProfile.id).limit(PAGE_SIZE).offset((page - 1) * PAGE_SIZE)
        )).all()
        response.headers["X-Total-Count"] = str(total)
        # One query for the whole page (rules and live bookings of every advocate on it), never one per advocate.
        next_slot = await availability.soonest_free_slots(db, [p.id for p, _ in rows], now)
        return [lawyer_out(p, u, next_available_at=next_slot[p.id]) for p, u in rows]

    rows = (await db.execute(stmt)).all()
    next_slot = await availability.soonest_free_slots(db, [p.id for p, _ in rows], now)
    far = datetime.max.replace(tzinfo=dt.timezone.utc)
    ranked = []
    for p, u in rows:
        soon = availability.is_soon(next_slot[p.id], now)  # ranking keeps its 7-day "available soon" window
        points, reasons = matching.score(p, need, soon)
        ranked.append((-points, soon or far, -p.created_at.timestamp(), str(p.id), p, u, reasons))
    ranked.sort(key=lambda r: r[:4])
    response.headers["X-Total-Count"] = str(len(ranked))
    window = ranked[(page - 1) * PAGE_SIZE : page * PAGE_SIZE]
    return [lawyer_out(p, u, reasons, next_slot[p.id]) for *_, p, u, reasons in window]


@router.get("/cities", response_model=list[str])
async def list_cities(db: AsyncSession = Depends(get_session)):
    """Distinct cities of the listed (verified) advocates, for the directory's city filter."""
    rows = await db.execute(
        select(AdvocateProfile.city).where(AdvocateProfile.verification_status == "verified").distinct()
    )
    by_key: dict[str, str] = {}
    for city in sorted(c for (c,) in rows):  # sorted first, so the spelling kept for a repeated city is stable
        name = " ".join(city.split())
        if name:
            by_key.setdefault(name.lower(), name)
    return sorted(by_key.values(), key=str.lower)


@router.get("/{slug}", response_model=LawyerOut, response_model_exclude_none=True)
async def get_lawyer(slug: str, db: AsyncSession = Depends(get_session), now: datetime = Depends(now_dep)):
    row = (await db.execute(_verified_pair().where(AdvocateProfile.slug == slug))).first()
    if row is None:
        raise AppError(404, "not_found", "Advocate not found.")
    profile, user = row
    next_slot = await availability.soonest_free_slots(db, [profile.id], now)
    return lawyer_out(profile, user, next_available_at=next_slot[profile.id])


@router.get("/{lawyer_id}/slots", response_model=SlotsOut)
async def get_slots(
    lawyer_id: str,
    date: dt.date,
    db: AsyncSession = Depends(get_session),
    now: datetime = Depends(now_dep),
):
    profile_id = parse_id(lawyer_id)
    exists = (await db.execute(
        select(AdvocateProfile.id).where(AdvocateProfile.id == profile_id, AdvocateProfile.verification_status == "verified")
    )).first()
    if not exists:
        raise AppError(404, "not_found", "Advocate not found.")
    availability.check_window(date, now)
    return SlotsOut(date=date.isoformat(), slots=await availability.free_slots(db, profile_id, date, now))


@router.get("/{lawyer_id}/slot-days", response_model=SlotDaysOut)
async def get_slot_days(lawyer_id: str, db: AsyncSession = Depends(get_session), now: datetime = Depends(now_dep)):
    profile_id = parse_id(lawyer_id)
    exists = (await db.execute(
        select(AdvocateProfile.id).where(AdvocateProfile.id == profile_id, AdvocateProfile.verification_status == "verified")
    )).first()
    if not exists:
        raise AppError(404, "not_found", "Advocate not found.")
    by_day = await availability.free_slots_by_day(db, profile_id, now)
    first = next((slots for _, slots in by_day if slots), [])
    return SlotDaysOut(days=[SlotDay(date=d.isoformat(), count=len(slots)) for d, slots in by_day], first_slots=first)
