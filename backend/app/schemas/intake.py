"""IntakeSchema: AGENTS.md section 7. Keys are snake_case here (unlike the camelCase API bodies)."""
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.core.constants import LANGUAGE_CODES

ShortText = Annotated[str, Field(min_length=1, max_length=300)]


class IntakeSchema(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="ignore")

    category: Literal["property", "family", "criminal", "consumer", "labour", "cyber", "business", "tenancy", "documents", "other"]
    urgency: Literal["low", "medium", "high", "emergency"]
    summary_en: str = Field(min_length=1, max_length=4000)
    facts_missing: list[ShortText] = Field(max_length=20)
    documents_needed: list[ShortText] = Field(max_length=30)
    recommended_help: Literal["lawyer", "legal_aid", "police", "govt_department", "information_only"]
    lawyer_specialisation: str | None = Field(default=None, max_length=100)
    language: str
    city: str | None = Field(default=None, max_length=120)

    @field_validator("language")
    @classmethod
    def _language(cls, v: str) -> str:
        if v not in LANGUAGE_CODES:
            raise ValueError("Unsupported language.")
        return v
