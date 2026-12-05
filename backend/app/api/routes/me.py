import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, Response
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import current_advocate, get_current_user, parse_id, require_client
from app.core.db import get_session
from app.core.errors import AppError
from app.models import AdvocateProfile, AvailabilityRule, Booking, CalendarEvent, Lead, User
from app.schemas.bookings import ChecklistItem, ClientBookingOut, ClientIntakeOut
from app.schemas.lawyers import lawyer_out
from app.schemas.me import (
    AdvocateProfileOut, AvailabilityIO, AvailabilityRuleIO, ClientProfileOut, EventIn, EventOut, EventPatch,
    ProfilePatch,
)

router = APIRouter(prefix="/me", tags=["me"])

IDENTITY_FIELDS = ("enrollment_number", "bar_council", "enrollment_year")  # changing these needs re-verification


# ---- Profile -------------------------------------------------------------------------------------

def advocate_profile_out(profile: AdvocateProfile, user: User) -> AdvocateProfileOut:
    base = lawyer_out(profile, user).model_dump()
    return AdvocateProfileOut(**base, email=user.email, phone=user.phone, rejection_reason=profile.rejection_reason)


@router.get("/profile", response_model=AdvocateProfileOut | ClientProfileOut, response_model_exclude_none=True)
async def get_profile(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_session)):
    if user.role == "advocate":
        _, profile = await current_advocate(user, db)
        return advocate_profile_out(profile, user)
    if user.role == "client":
        return ClientProfileOut(
            id=str(user.id), name=user.full_name, email=user.email, phone=user.phone, language=user.preferred_language,
            created_at=user.created_at,
        )
    raise AppError(403, "forbidden", "This account has no profile.")


@router.patch("/profile", response_model=AdvocateProfileOut, response_model_exclude_none=True)
async def patch_profile(body: ProfilePatch, ctx=Depends(current_advocate), db: AsyncSession = Depends(get_session)):
    user, profile = ctx
    changes = body.model_dump(exclude_unset=True, exclude_none=True)
    if "name" in changes:
        user.full_name = changes.pop("name")
    reverify = False
    if "enrollment_number" in changes:
        value = changes.pop("enrollment_number").upper()
        reverify |= value != profile.enrollment_no
        profile.enrollment_no = value
    if "bar_council" in changes:
        value = changes.pop("bar_council")
        reverify |= value != profile.bar_council_state
        profile.bar_council_state = value
    if "enrollment_year" in changes:
        value = changes.pop("enrollment_year")
        reverify |= value != profile.enrollment_year
        profile.enrollment_year = value
        profile.years_experience = max(0, datetime.now().year - value)
    columns = {
        "city": "city", "state": "state", "courts": "courts", "practice_areas": "specialisations",
        "languages": "languages", "fee_inr": "consult_fee_inr", "fee_notes": "fee_notes", "modes": "consult_modes",
        "education": "education", "bio": "bio",
    }
    for field, value in changes.items():
        setattr(profile, columns[field], value if value != "" else None)
    if reverify:
        # The new enrollment details have not been checked against the Bar Council roll.
        profile.verification_status = "pending"
        profile.rejection_reason = None
    await db.commit()
    return advocate_profile_out(profile, user)


# ---- Availability -------------------------------------------------------------------------------

def _hhmm(t) -> str:
    return t.strftime("%H:%M")


async def _rules(db: AsyncSession, profile_id: uuid.UUID) -> list[AvailabilityRuleIO]:
    rows = (await db.execute(
        select(AvailabilityRule).where(AvailabilityRule.advocate_id == profile_id)
        .order_by(AvailabilityRule.weekday, AvailabilityRule.start_time)
    )).scalars()
    return [AvailabilityRuleIO(weekday=r.weekday, start_time=_hhmm(r.start_time), end_time=_hhmm(r.end_time)) for r in rows]


@router.get("/availability", response_model=AvailabilityIO)
async def get_availability(ctx=Depends(current_advocate), db: AsyncSession = Depends(get_session)):
    return AvailabilityIO(rules=await _rules(db, ctx[1].id))


@router.put("/availability", response_model=AvailabilityIO)
async def put_availability(body: AvailabilityIO, ctx=Depends(current_advocate), db: AsyncSession = Depends(get_session)):
    """Replaces the whole weekly schedule. Existing bookings are not touched."""
    from datetime import time

    _, profile = ctx
    await db.execute(delete(AvailabilityRule).where(AvailabilityRule.advocate_id == profile.id))
    for r in body.rules:
        db.add(AvailabilityRule(
            advocate_id=profile.id, weekday=r.weekday, slot_minutes=30,
            start_time=time(int(r.start_time[:2]), int(r.start_time[3:])),
            end_time=time(int(r.end_time[:2]), int(r.end_time[3:])),
        ))
    await db.commit()
    return AvailabilityIO(rules=await _rules(db, profile.id))


# ---- Client bookings ---------------------------------------------------------------------------

@router.get("/bookings", response_model=list[ClientBookingOut], response_model_exclude_none=True)
async def my_bookings(user: User = Depends(require_client), db: AsyncSession = Depends(get_session)):
    rows = (await db.execute(
        select(Booking, AdvocateProfile, User, Lead)
        .join(AdvocateProfile, AdvocateProfile.id == Booking.advocate_id)
        .join(User, User.id == AdvocateProfile.user_id)
        .outerjoin(Lead, Lead.id == Booking.lead_id)
        .where(Booking.client_user_id == user.id)
        .order_by(Booking.slot_start.desc(), Booking.id)
    )).all()
    out = []
    for booking, profile, advocate_user, lead in rows:
        intake = None
        if lead is not None and lead.intake is not None:
            intake = ClientIntakeOut(
                summary=lead.intake["summary_en"], documents_needed=lead.intake.get("documents_needed", []),
                document_checklist=[ChecklistItem(**i) for i in lead.document_checklist],
            )
        out.append(ClientBookingOut(
            id=str(booking.id), status=booking.status, slot_start=booking.slot_start, slot_end=booking.slot_end,
            mode=booking.mode, advocate_name=advocate_user.full_name, advocate_slug=profile.slug,
            lead_id=str(booking.lead_id) if booking.lead_id else None,
            decline_reason=lead.decline_reason if lead is not None and booking.status == "declined" else None,
            created_at=booking.created_at, intake=intake,
        ))
    return out


# ---- Calendar events (any signed-in user; every query is scoped to the caller) ------------------

def event_out(e: CalendarEvent) -> EventOut:
    return EventOut(
        id=str(e.id), type=e.type, title=e.title, start=e.start_at, duration_min=e.duration_min, all_day=e.all_day,
        with_name=e.with_name, mode=e.mode, location=e.location, notes=e.notes, status=e.status,
        sample=e.sample or None, created_at=e.created_at,
    )


def _new_event(user: User, data: EventIn) -> CalendarEvent:
    return CalendarEvent(
        user_id=user.id, type=data.type, title=data.title, start_at=data.start, duration_min=data.duration_min,
        all_day=data.all_day, with_name=data.with_name, mode=data.mode, location=data.location, notes=data.notes,
        status=data.status, sample=bool(data.sample),
    )


@router.get("/events", response_model=list[EventOut], response_model_exclude_none=True)
async def list_events(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_session)):
    rows = await db.execute(
        select(CalendarEvent).where(CalendarEvent.user_id == user.id).order_by(CalendarEvent.start_at, CalendarEvent.id)
    )
    return [event_out(e) for e in rows.scalars()]


@router.post("/events", status_code=201, response_model=EventOut, response_model_exclude_none=True)
async def create_event(body: EventIn, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_session)):
    event = _new_event(user, body)
    db.add(event)
    await db.commit()
    return event_out(event)


@router.post("/events/bulk", status_code=201, response_model=list[EventOut], response_model_exclude_none=True)
async def create_events(body: list[EventIn], user: User = Depends(get_current_user), db: AsyncSession = Depends(get_session)):
    if len(body) > 200:
        raise AppError(422, "validation_error", "Please send at most 200 events at a time.")
    events = [_new_event(user, item) for item in body]
    db.add_all(events)
    await db.commit()
    return [event_out(e) for e in events]


async def _own_event(db: AsyncSession, user: User, raw_id: str) -> CalendarEvent:
    event = (await db.execute(
        select(CalendarEvent).where(CalendarEvent.id == parse_id(raw_id), CalendarEvent.user_id == user.id)
    )).scalar_one_or_none()
    if event is None:
        raise AppError(404, "event_not_found", "This event no longer exists.")
    return event


@router.patch("/events/{event_id}", response_model=EventOut, response_model_exclude_none=True)
async def update_event(
    event_id: str, body: EventPatch, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_session)
):
    event = await _own_event(db, user, event_id)
    nullable = {"with_name", "mode", "location", "notes"}
    columns = {"start": "start_at"}
    for field, value in body.model_dump(exclude_unset=True).items():
        if value is None and field not in nullable:
            continue
        if field == "sample":
            value = bool(value)
        setattr(event, columns.get(field, field), value)
    await db.commit()
    return event_out(event)


@router.delete("/events/{event_id}", status_code=204)
async def delete_event(event_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_session)):
    event = await _own_event(db, user, event_id)
    await db.delete(event)
    await db.commit()
    return Response(status_code=204)
