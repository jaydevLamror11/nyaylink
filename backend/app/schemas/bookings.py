import datetime as dt
import uuid

from pydantic import Field, field_validator

from app.core.constants import normalize_indian_mobile
from app.models.enums import CONSULT_MODES
from app.schemas.auth import Name, Phone
from app.schemas.base import CamelModel, IstDateTime


class BookingCreate(CamelModel):
    lawyer_id: uuid.UUID
    slot_start: dt.datetime
    mode: str
    citizen_name: Name
    citizen_phone: Phone
    consent_shared: bool
    # Validated against IntakeSchema in the handler, and only when consent_shared is true.
    intake: dict | None = None

    @field_validator("slot_start")
    @classmethod
    def _aware(cls, v: dt.datetime) -> dt.datetime:
        if v.tzinfo is None:
            raise ValueError("Include a timezone offset, e.g. +05:30.")
        return v

    @field_validator("mode")
    @classmethod
    def _mode(cls, v: str) -> str:
        if v not in CONSULT_MODES:
            raise ValueError("Choose a valid consultation mode.")
        return v


class BookingCreated(CamelModel):
    id: str
    status: str
    slot_start: IstDateTime
    slot_end: IstDateTime
    mode: str
    lawyer_name: str
    lawyer_slug: str
    lead_created: bool


class AdvocateBookingOut(CamelModel):
    id: str
    status: str
    slot_start: IstDateTime
    slot_end: IstDateTime
    mode: str
    lead_id: str | None = None
    # Present only once the citizen has consented and the booking is confirmed.
    citizen_name: str | None = None
    citizen_phone: str | None = None


class ClientIntakeOut(CamelModel):
    summary: str
    documents_needed: list[str]
    document_checklist: list["ChecklistItem"]


class ChecklistItem(CamelModel):
    label: str = Field(min_length=1, max_length=300)
    done: bool = False


class ClientBookingOut(CamelModel):
    id: str
    status: str
    slot_start: IstDateTime
    slot_end: IstDateTime
    mode: str
    advocate_name: str
    advocate_slug: str
    created_at: IstDateTime
    intake: ClientIntakeOut | None = None


ClientIntakeOut.model_rebuild()
