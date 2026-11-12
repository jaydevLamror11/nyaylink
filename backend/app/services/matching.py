"""Directory ranking: AGENTS.md section 8. No other factors, ever."""
from dataclasses import dataclass
from functools import cached_property
from datetime import datetime

from app.core.cities import state_for_city
from app.models import AdvocateProfile

LANGUAGE_NAMES = {
    "en-IN": "English", "hi-IN": "Hindi", "bn-IN": "Bengali", "ta-IN": "Tamil", "te-IN": "Telugu",
    "mr-IN": "Marathi", "gu-IN": "Gujarati", "kn-IN": "Kannada", "ml-IN": "Malayalam", "pa-IN": "Punjabi",
    "or-IN": "Odia", "ur-IN": "Urdu",
}
CATEGORY_LABELS = {
    "property": "property", "family": "family", "criminal": "criminal", "consumer": "consumer",
    "labour": "labour", "cyber": "cyber", "business": "business", "tenancy": "tenancy",
    "documents": "documentation", "other": "general",
}


@dataclass
class Need:
    category: str | None = None
    language: str | None = None
    city: str | None = None
    state: str | None = None  # optional `state` request parameter: overrides the state looked up from the city

    @cached_property
    def effective_state(self) -> str | None:
        """The explicit state if given, else the city's state from the fixed table (None for an unknown city)."""
        return self.state or state_for_city(self.city)

    @property
    def active(self) -> bool:
        return bool(self.category or self.language or self.city or self.state)


def score(profile: AdvocateProfile, need: Need, soonest: datetime | None) -> tuple[int, list[str]]:
    total = 0
    reasons: list[str] = []
    state = need.effective_state
    if need.category and need.category in profile.specialisations:
        total += 40
        reasons.append(f"Handles {CATEGORY_LABELS.get(need.category, need.category)} matters")
    if need.language and need.language in profile.languages:
        total += 25
        reasons.append(f"Speaks {LANGUAGE_NAMES.get(need.language, need.language)}")
    if need.city and profile.city.strip().lower() == need.city.strip().lower():
        total += 20
        reasons.append("Same city")
    elif state and profile.state and profile.state.strip().lower() == state.strip().lower():
        total += 10
        reasons.append("Same state")
    if soonest is not None:
        total += 10
        reasons.append("Open slot in the next 7 days")
    if (profile.years_experience or 0) >= 5:
        total += 5
        reasons.append("5+ years of experience")
    return total, reasons
