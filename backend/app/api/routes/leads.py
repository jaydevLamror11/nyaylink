from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import current_advocate, parse_id
from app.core.db import get_session
from app.core.errors import AppError
from app.models import AdvocateProfile, Booking, Lead
from app.models.enums import LEAD_STATUSES
from app.schemas.bookings import ChecklistItem
from app.schemas.leads import ChecklistPatch, DeclineIn, LeadBookingOut, LeadOut

router = APIRouter(prefix="/leads", tags=["leads"])


def lead_out(lead: Lead, booking: Booking | None) -> LeadOut:
    intake = lead.intake or {}
    out = LeadOut(
        id=str(lead.id), status=lead.status, category=lead.category, urgency=lead.urgency, language=lead.language,
        summary=intake.get("summary_en"), facts_missing=intake.get("facts_missing", []),
        documents_needed=intake.get("documents_needed", []), recommended_help=intake.get("recommended_help"),
        summary_shared=lead.intake is not None,
        lawyer_specialisation=intake.get("lawyer_specialisation"), city=intake.get("city"),
        document_checklist=[ChecklistItem(**i) for i in lead.document_checklist],
        decline_reason=lead.decline_reason, created_at=lead.created_at,
        booking=LeadBookingOut(
            id=str(booking.id), slot_start=booking.slot_start, slot_end=booking.slot_end, mode=booking.mode,
            status=booking.status,
        ) if booking else None,
    )
    if lead.status == "accepted" and booking is not None:
        out.citizen_name, out.citizen_phone = booking.citizen_name, booking.citizen_phone
    return out


async def _own(db: AsyncSession, profile: AdvocateProfile, raw_id: str) -> tuple[Lead, Booking | None]:
    """Leads of other advocates are indistinguishable from leads that do not exist."""
    lead = (await db.execute(
        select(Lead).where(Lead.id == parse_id(raw_id), Lead.advocate_id == profile.id)
    )).scalar_one_or_none()
    if lead is None:
        raise AppError(404, "not_found", "Lead not found.")
    booking = await db.get(Booking, lead.booking_id) if lead.booking_id else None
    return lead, booking


@router.get("", response_model=list[LeadOut], response_model_exclude_none=True)
async def list_leads(status: str | None = None, ctx=Depends(current_advocate), db: AsyncSession = Depends(get_session)):
    _, profile = ctx
    if status is not None and status not in LEAD_STATUSES:
        raise AppError(422, "validation_error", "Please check these fields: status.")
    stmt = select(Lead, Booking).outerjoin(Booking, Booking.id == Lead.booking_id).where(Lead.advocate_id == profile.id)
    if status:
        stmt = stmt.where(Lead.status == status)
    rows = (await db.execute(stmt.order_by(Lead.created_at.desc(), Lead.id))).all()
    return [lead_out(lead, booking) for lead, booking in rows]


@router.get("/{lead_id}", response_model=LeadOut, response_model_exclude_none=True)
async def get_lead(lead_id: str, ctx=Depends(current_advocate), db: AsyncSession = Depends(get_session)):
    return lead_out(*await _own(db, ctx[1], lead_id))


@router.post("/{lead_id}/accept", response_model=LeadOut, response_model_exclude_none=True)
async def accept_lead(lead_id: str, ctx=Depends(current_advocate), db: AsyncSession = Depends(get_session)):
    _, profile = ctx
    lead, booking = await _own(db, profile, lead_id)
    if profile.verification_status != "verified":
        raise AppError(403, "not_verified", "Your enrollment must be verified before you can accept bookings.")
    if lead.status != "new" or booking is None or booking.status != "requested":
        raise AppError(409, "invalid_state", "This lead can no longer be accepted.")
    lead.status = "accepted"
    booking.status = "confirmed"
    await db.commit()
    return lead_out(lead, booking)


@router.post("/{lead_id}/decline", response_model=LeadOut, response_model_exclude_none=True)
async def decline_lead(
    lead_id: str, body: DeclineIn | None = None, ctx=Depends(current_advocate), db: AsyncSession = Depends(get_session)
):
    lead, booking = await _own(db, ctx[1], lead_id)
    if lead.status != "new" or booking is None or booking.status != "requested":
        raise AppError(409, "invalid_state", "This lead can no longer be declined.")
    lead.status = "declined"
    lead.decline_reason = (body.reason.strip() or None) if body and body.reason else None
    booking.status = "declined"  # frees the slot: the unique index ignores declined bookings
    await db.commit()
    return lead_out(lead, booking)


@router.patch("/{lead_id}/checklist", response_model=LeadOut, response_model_exclude_none=True)
async def update_checklist(
    lead_id: str, body: ChecklistPatch, ctx=Depends(current_advocate), db: AsyncSession = Depends(get_session)
):
    lead, booking = await _own(db, ctx[1], lead_id)
    lead.document_checklist = [item.model_dump(by_alias=False) for item in body.items]
    await db.commit()
    return lead_out(lead, booking)
