import datetime as dt
import re
from typing import Literal

from pydantic import Field, field_validator, model_validator

from app.core.constants import BAR_COUNCIL_CODES, LANGUAGE_CODES
from app.models.enums import CATEGORIES, CONSULT_MODES, EVENT_STATUSES, EVENT_TYPES
from app.schemas.auth import Name, _subset
from app.schemas.base import CamelModel, IstDateTime
from app.schemas.lawyers import LawyerOut


class AdvocateProfileOut(LawyerOut):
    """types.ts AdvocateProfile: Lawyer plus email and phone. Also reports a rejection reason."""

    email: str | None = None
    phone: str | None = None
    rejection_reason: str | None = None


class ClientProfileOut(CamelModel):
    id: str
    name: str
    email: str | None = None
    phone: str | None = None
    language: str | None = None
    created_at: IstDateTime


class ProfilePatch(CamelModel):
    """Factual fields only. Phone and email are not editable here."""

    name: Name | None = None
    city: str | None = Field(default=None, min_length=2, max_length=120)
    state: str | None = Field(default=None, min_length=2, max_length=120)
    courts: list[str] | None = Field(default=None, max_length=20)
    practice_areas: list[str] | None = None
    languages: list[str] | None = None
    fee_inr: int | None = Field(default=None, ge=0, le=50000)
    fee_notes: str | None = Field(default=None, max_length=300)
    modes: list[str] | None = None
    education: str | None = Field(default=None, max_length=500)
    bio: str | None = Field(default=None, max_length=1500)
    enrollment_number: str | None = Field(default=None, min_length=4, max_length=30, pattern=r"^[A-Za-z0-9/-]+$")
    bar_council: str | None = None
    enrollment_year: int | None = None

    @field_validator("courts")
    @classmethod
    def _courts(cls, v):
        if v is None:
            return v
        cleaned = [c.strip() for c in v if c.strip()]
        if any(len(c) > 120 for c in cleaned):
            raise ValueError("Court names are too long.")
        return cleaned

    @field_validator("practice_areas")
    @classmethod
    def _areas(cls, v):
        return None if v is None else _subset(v, CATEGORIES, "practice areas")

    @field_validator("languages")
    @classmethod
    def _langs(cls, v):
        return None if v is None else _subset(v, LANGUAGE_CODES, "languages")

    @field_validator("modes")
    @classmethod
    def _modes(cls, v):
        return None if v is None else _subset(v, CONSULT_MODES, "consultation modes")

    @field_validator("bar_council")
    @classmethod
    def _bar(cls, v):
        if v is not None and v not in BAR_COUNCIL_CODES:
            raise ValueError("Choose a valid State Bar Council.")
        return v

    @field_validator("enrollment_year")
    @classmethod
    def _year(cls, v):
        if v is not None and not 1961 <= v <= dt.date.today().year:
            raise ValueError("Enter a valid enrollment year.")
        return v


_HHMM = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")


class AvailabilityRuleIO(CamelModel):
    weekday: int = Field(ge=0, le=6, description="0 = Sunday .. 6 = Saturday")
    start_time: str
    end_time: str

    @field_validator("start_time", "end_time")
    @classmethod
    def _time(cls, v: str) -> str:
        if not _HHMM.match(v):
            raise ValueError("Use HH:MM, 24-hour.")
        if int(v[3:]) % 30:
            raise ValueError("Times must be on the hour or half hour.")
        return v

    @model_validator(mode="after")
    def _order(self):
        if self.start_time >= self.end_time:
            raise ValueError("Start must be before end.")
        return self


class AvailabilityIO(CamelModel):
    rules: list[AvailabilityRuleIO] = Field(max_length=70)

    @model_validator(mode="after")
    def _no_overlap(self):
        by_day: dict[int, list[AvailabilityRuleIO]] = {}
        for r in self.rules:
            by_day.setdefault(r.weekday, []).append(r)
        for rules in by_day.values():
            rules.sort(key=lambda r: r.start_time)
            for a, b in zip(rules, rules[1:]):
                if b.start_time < a.end_time:
                    raise ValueError("Availability windows on the same day must not overlap.")
        return self


# ---- Calendar events (types.ts CalendarEvent / CalendarEventInput) ----------------------------

EventType = Literal["consultation", "hearing", "deadline", "reminder"]
EventStatus = Literal["scheduled", "completed", "cancelled"]
assert set(EventType.__args__) == set(EVENT_TYPES) and set(EventStatus.__args__) == set(EVENT_STATUSES)


class EventIn(CamelModel):
    type: EventType
    title: str = Field(min_length=1, max_length=200)
    start: dt.datetime
    duration_min: int = Field(ge=0, le=24 * 60)
    all_day: bool
    with_name: str | None = Field(default=None, max_length=120)
    mode: str | None = Field(default=None, max_length=32)
    location: str | None = Field(default=None, max_length=200)
    notes: str | None = Field(default=None, max_length=2000)
    status: EventStatus = "scheduled"
    sample: bool | None = None

    @field_validator("start")
    @classmethod
    def _aware(cls, v: dt.datetime) -> dt.datetime:
        if v.tzinfo is None:
            raise ValueError("Include a timezone offset.")
        return v


class EventPatch(CamelModel):
    type: EventType | None = None
    title: str | None = Field(default=None, min_length=1, max_length=200)
    start: dt.datetime | None = None
    duration_min: int | None = Field(default=None, ge=0, le=24 * 60)
    all_day: bool | None = None
    with_name: str | None = Field(default=None, max_length=120)
    mode: str | None = Field(default=None, max_length=32)
    location: str | None = Field(default=None, max_length=200)
    notes: str | None = Field(default=None, max_length=2000)
    status: EventStatus | None = None
    sample: bool | None = None

    @field_validator("start")
    @classmethod
    def _aware(cls, v):
        if v is not None and v.tzinfo is None:
            raise ValueError("Include a timezone offset.")
        return v


class EventOut(CamelModel):
    id: str
    type: str
    title: str
    start: IstDateTime
    duration_min: int
    all_day: bool
    with_name: str | None = None
    mode: str | None = None
    location: str | None = None
    notes: str | None = None
    status: str
    sample: bool | None = None
    created_at: IstDateTime


class RejectIn(CamelModel):
    reason: str = Field(min_length=3, max_length=500)


class AdminAdvocateOut(CamelModel):
    id: str
    user_id: str
    name: str
    email: str | None = None
    phone: str | None = None
    city: str
    bar_council: str
    enrollment_number: str
    enrollment_year: int
    practice_areas: list[str]
    languages: list[str]
    verification_status: str
    rejection_reason: str | None = None
    created_at: IstDateTime
