import datetime as dt
import hashlib
import hmac
import secrets
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Header, Query, Request, Response
from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import booking_ip_limit, current_advocate, now_dep, optional_user, parse_id, public_ip_limit
from app.core.db import get_session
from app.core.errors import AppError
from app.models import AdvocateProfile, Booking, Lead, User
from app.schemas.base import IST
from app.schemas.bookings import AdvocateBookingOut, BookingConfirmation, BookingCreate, BookingCreated
from app.schemas.intake import IntakeSchema
from app.services import availability
from app.core.config import get_settings
from app.models import Consultation
from app.services.ai.conversations import session_id

router = APIRouter(prefix="/bookings", tags=["bookings"])

REVEALED = ("confirmed", "completed")
CONFIRMATION_TTL = dt.timedelta(days=7)


def confirmation_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def booking_for_advocate(b: Booking) -> AdvocateBookingOut:
    out = AdvocateBookingOut(
        id=str(b.id), status=b.status, slot_start=b.slot_start, slot_end=b.slot_end, mode=b.mode,
        lead_id=str(b.lead_id) if b.lead_id else None,
    )
    # Every booking carries contact consent; the details are still hidden until the advocate accepts.
    if b.consent_shared and b.status in REVEALED:
        out.citizen_name, out.citizen_phone = b.citizen_name, b.citizen_phone
    return out


@router.post(
    "", status_code=201, response_model=BookingCreated, response_model_exclude_none=True,
    dependencies=[Depends(public_ip_limit), Depends(booking_ip_limit)],
)
async def create_booking(
    body: BookingCreate,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_session),
    user: User | None = Depends(optional_user),
    now: datetime = Depends(now_dep),
):
    row = (await db.execute(
        select(AdvocateProfile, User).join(User, User.id == AdvocateProfile.user_id).where(
            AdvocateProfile.id == body.lawyer_id, AdvocateProfile.verification_status == "verified"
        )
    )).first()
    if row is None:
        raise AppError(404, "not_found", "Advocate not found.")
    profile, advocate_user = row
    if body.mode not in profile.consult_modes:
        raise AppError(422, "mode_not_offered", "This advocate does not offer that consultation mode.")

    start = body.slot_start.astimezone(IST)
    availability.check_window(start.date(), now)
    grid, taken = await availability.day_slots(db, profile.id, start.date(), now)
    if start not in grid:
        raise AppError(422, "slot_unavailable", "That is not a bookable time for this advocate.")
    if start in taken:
        raise AppError(409, "slot_taken", "That slot is no longer available. Please choose another.")

    consultation = None
    if body.consent_share_summary and body.consultation_id is not None:
        sid = session_id(request, response, get_settings())
        consultation = await request.app.state.ai_conversations.get(
            body.consultation_id, sid, user, "hi-IN", db, now
        )
        body.intake = consultation.intake
    intake: IntakeSchema | None = None
    if body.consent_share_summary and body.intake is not None:
        try:
            intake = IntakeSchema.model_validate(body.intake)
        except ValidationError as exc:
            fields = sorted({"intake." + ".".join(str(p) for p in e["loc"]) for e in exc.errors()})
            raise AppError(422, "validation_error", "Please check these fields: " + ", ".join(fields) + ".") from None

    # Without an account the booking id alone must not open the confirmation page: issue a separate secret.
    token: str | None = None
    token_fields: dict = {}
    if user is None or user.role != "client":
        token = secrets.token_urlsafe(32)
        token_fields = {"confirmation_token_hash": confirmation_hash(token), "confirmation_expires_at": now + CONFIRMATION_TTL}
    booking = Booking(
        **token_fields,
        advocate_id=profile.id,
        client_user_id=user.id if user is not None and user.role == "client" else None,
        slot_start=start.astimezone(timezone.utc),
        slot_end=(start + availability.SLOT).astimezone(timezone.utc),
        mode=body.mode, status="requested", citizen_name=body.citizen_name, citizen_phone=body.citizen_phone,
        consent_shared=True,  # contact consent is required to get this far
    )
    db.add(booking)
    try:
        await db.flush()  # the partial unique index rejects a concurrent double booking here
        # Every booking is a lead: the request the advocate accepts or declines. The AI summary is attached
        # only with the separate summary consent.
        lead = Lead(
            advocate_id=profile.id, booking_id=booking.id, status="new",
            **(
                dict(
                    intake=intake.model_dump(), category=intake.category, urgency=intake.urgency,
                    language=intake.language, document_checklist=[{"label": d, "done": False} for d in intake.documents_needed],
                ) if intake is not None else {}
            ),
        )
        db.add(lead)
        await db.flush()
        booking.lead_id = lead.id
        if consultation is not None and consultation.saved and intake is not None:
            saved = await db.get(Consultation, consultation.id)
            if saved is not None:
                saved.lead_id = lead.id
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise AppError(409, "slot_taken", "That slot is no longer available. Please choose another.") from None

    return BookingCreated(
        id=str(booking.id), status=booking.status, slot_start=booking.slot_start, slot_end=booking.slot_end,
        mode=booking.mode, lawyer_name=advocate_user.full_name, lawyer_slug=profile.slug,
        lead_id=str(booking.lead_id), summary_shared=intake is not None, confirmation_token=token,
    )


@router.get(
    "/{booking_id}/confirmation", response_model=BookingConfirmation, dependencies=[Depends(public_ip_limit)],
)
async def booking_confirmation(
    booking_id: str,
    x_confirmation_token: str | None = Header(default=None),
    db: AsyncSession = Depends(get_session),
    user: User | None = Depends(optional_user),
    now: datetime = Depends(now_dep),
):
    """What the confirmation page shows after a request: the advocate, the slot, the mode and the status.

    Never the citizen's name, phone, case summary or checklist, whoever asks. A booking made while signed in is
    visible to that client alone. A booking made without an account needs the confirmation token that was issued
    with it (header `X-Confirmation-Token`, valid 7 days; a header rather than a query string so it stays out of
    access logs). Every other case is a plain 404.
    """
    row = (await db.execute(
        select(Booking, AdvocateProfile, User)
        .join(AdvocateProfile, AdvocateProfile.id == Booking.advocate_id)
        .join(User, User.id == AdvocateProfile.user_id)
        .where(Booking.id == parse_id(booking_id))
    )).first()
    not_found = AppError(404, "not_found", "Booking not found.")
    if row is None:
        raise not_found
    booking, profile, advocate_user = row
    if booking.client_user_id is not None:
        if user is None or user.id != booking.client_user_id:
            raise not_found
    else:
        stored, expires = booking.confirmation_token_hash, booking.confirmation_expires_at
        # Always run one comparison so a missing token and a wrong one take the same path.
        supplied = confirmation_hash(x_confirmation_token or "")
        match = stored is not None and hmac.compare_digest(supplied.encode(), stored.encode())
        if not (match and x_confirmation_token and expires is not None and expires > now):
            raise not_found
    return BookingConfirmation(
        id=str(booking.id), status=booking.status, slot_start=booking.slot_start, slot_end=booking.slot_end,
        mode=booking.mode, lawyer_name=advocate_user.full_name, lawyer_slug=profile.slug,
    )


@router.get("", response_model=list[AdvocateBookingOut], response_model_exclude_none=True)
async def list_week(
    week_start: dt.date | None = Query(None, alias="weekStart"),
    ctx=Depends(current_advocate),
    db: AsyncSession = Depends(get_session),
    now: datetime = Depends(now_dep),
):
    _, profile = ctx
    if week_start is None:
        today = availability.ist_today(now)
        week_start = today - dt.timedelta(days=today.weekday())
    if week_start.weekday() != 0:
        raise AppError(422, "validation_error", "Please check these fields: weekStart.")
    lo, _ = availability.day_range(week_start)
    hi = lo + dt.timedelta(days=7)
    rows = await db.execute(
        select(Booking).where(
            Booking.advocate_id == profile.id, Booking.slot_start >= lo, Booking.slot_start < hi,
            Booking.status.notin_(availability.NOT_LIVE),
        ).order_by(Booking.slot_start)
    )
    return [booking_for_advocate(b) for b in rows.scalars()]


@router.post("/{booking_id}/complete", response_model=AdvocateBookingOut, response_model_exclude_none=True)
async def complete_booking(
    booking_id: str,
    ctx=Depends(current_advocate),
    db: AsyncSession = Depends(get_session),
    now: datetime = Depends(now_dep),
):
    _, profile = ctx
    booking = (await db.execute(
        select(Booking).where(Booking.id == parse_id(booking_id), Booking.advocate_id == profile.id)
    )).scalar_one_or_none()
    if booking is None:
        raise AppError(404, "not_found", "Booking not found.")
    if booking.status != "confirmed":
        raise AppError(409, "invalid_state", "Only confirmed bookings can be completed.")
    if booking.slot_end > now:
        raise AppError(409, "slot_not_passed", "This consultation has not taken place yet.")
    booking.status = "completed"
    await db.commit()
    return booking_for_advocate(booking)
