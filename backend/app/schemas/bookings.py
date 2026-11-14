import datetime as dt
import uuid

from pydantic import AliasChoices, Field, field_validator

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
    # Required, and must be true: without it the advocate cannot arrange the consultation. `consentShared` is the
    # old name of this field and is still accepted.
    consent_contact: bool = Field(validation_alias=AliasChoices("consentContact", "consentShared", "consent_contact"))
    # Optional, separate consent to attach the AI case summary to the lead.
    consent_share_summary: bool = False
    # Validated against IntakeSchema in the handler, and only used when consent_share_summary is true.
    intake: dict | None = None
    # Authorised server-side consultation handoff. Ignored without summary consent.
    consultation_id: uuid.UUID | None = None

    @field_validator("consent_contact")
    @classmethod
    def _contact_consent(cls, v: bool) -> bool:
        if v is not True:
            raise ValueError("Consent to share your contact details is required to book.")
        return v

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
    lead_id: str
    summary_shared: bool
    # Only for a booking made without an account, and only in this one response: the secret that opens
    # /book/confirmed/<id>?t=<token>. The server keeps just its hash.
    confirmation_token: str | None = None


class BookingConfirmation(CamelModel):
    """The only fields the confirmation endpoint ever returns: nothing about the citizen or the case."""

    id: str
    status: str
    slot_start: IstDateTime
    slot_end: IstDateTime
    mode: str
    lawyer_name: str
    lawyer_slug: str


class AdvocateBookingOut(CamelModel):
    id: str
    status: str
    slot_start: IstDateTime
    slot_end: IstDateTime
    mode: str
    lead_id: str | None = None
    # Revealed once the advocate has accepted the booking.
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
    lead_id: str | None = None
    decline_reason: str | None = None
    created_at: IstDateTime
    intake: ClientIntakeOut | None = None


ClientIntakeOut.model_rebuild()
