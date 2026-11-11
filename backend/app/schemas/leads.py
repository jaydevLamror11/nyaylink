from pydantic import Field

from app.schemas.base import CamelModel, IstDateTime
from app.schemas.bookings import ChecklistItem


class LeadBookingOut(CamelModel):
    id: str
    slot_start: IstDateTime
    slot_end: IstDateTime
    mode: str
    status: str


class LeadOut(CamelModel):
    id: str
    status: str
    category: str
    urgency: str
    language: str
    summary: str
    facts_missing: list[str]
    documents_needed: list[str]
    recommended_help: str
    lawyer_specialisation: str | None = None
    city: str | None = None
    document_checklist: list[ChecklistItem]
    decline_reason: str | None = None
    booking: LeadBookingOut | None = None
    created_at: IstDateTime
    # Revealed only after the advocate accepts the lead (AGENTS.md section 6).
    citizen_name: str | None = None
    citizen_phone: str | None = None


class DeclineIn(CamelModel):
    reason: str | None = Field(default=None, max_length=500)


class ChecklistPatch(CamelModel):
    items: list[ChecklistItem] = Field(max_length=30)
