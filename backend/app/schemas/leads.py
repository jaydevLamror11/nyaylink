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
    # The four summary fields below are absent when the citizen did not share their case summary.
    category: str | None = None
    urgency: str | None = None
    language: str | None = None
    summary: str | None = None
    facts_missing: list[str] = []
    documents_needed: list[str] = []
    recommended_help: str | None = None
    summary_shared: bool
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
