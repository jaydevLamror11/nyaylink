from datetime import datetime
from typing import Literal

from app.models import AdvocateProfile, User
from app.schemas.base import CamelModel, IstDateTime


class MatchReason(CamelModel):
    """Why an advocate matched: a code the frontend translates, plus the value it refers to (category id, language tag)."""

    code: Literal["handles_category", "speaks_language", "same_city", "same_state", "available_soon", "experienced"]
    value: str | None = None


class LawyerOut(CamelModel):
    """src/lib/api/types.ts Lawyer, plus a few more factual fields (AGENTS.md section 6) and match reasons."""

    id: str
    slug: str
    name: str
    city: str
    state: str | None = None
    bar_council: str
    enrollment_number: str
    enrollment_year: int
    years_experience: int | None = None
    courts: list[str]
    practice_areas: list[str]
    languages: list[str]
    fee_inr: int | None = None
    fee_notes: str | None = None
    modes: list[str]
    education: str | None = None
    bio: str | None = None
    verification_status: str
    created_at: IstDateTime
    reasons: list[MatchReason] | None = None
    # First free slot in the next 14 days (IST). Omitted when the advocate has none open.
    next_available_at: IstDateTime | None = None


def lawyer_out(
    profile: AdvocateProfile, user: User, reasons: list[MatchReason] | None = None, next_available_at: datetime | None = None
) -> LawyerOut:
    return LawyerOut(
        id=str(profile.id), slug=profile.slug, name=user.full_name, city=profile.city, state=profile.state,
        bar_council=profile.bar_council_state, enrollment_number=profile.enrollment_no,
        enrollment_year=profile.enrollment_year, years_experience=profile.years_experience,
        courts=profile.courts, practice_areas=profile.specialisations, languages=profile.languages,
        fee_inr=profile.consult_fee_inr, fee_notes=profile.fee_notes, modes=profile.consult_modes,
        education=profile.education, bio=profile.bio, verification_status=profile.verification_status,
        created_at=profile.created_at, reasons=reasons, next_available_at=next_available_at,
    )


class SlotsOut(CamelModel):
    date: str
    slots: list[IstDateTime]


class SlotDay(CamelModel):
    date: str
    count: int


class SlotDaysOut(CamelModel):
    """The next 14 days at a glance (how many free slots each day has) plus the slots of the first day that has any,
    so the booking panel needs one request to draw the day strip and the first list of times."""

    days: list[SlotDay]
    first_slots: list[IstDateTime]
