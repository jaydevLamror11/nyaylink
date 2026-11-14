import uuid

from pydantic import Field, field_validator

from app.core.constants import LANGUAGE_CODES
from app.schemas.base import CamelModel


class LanguageBody(CamelModel):
    language: str

    @field_validator("language")
    @classmethod
    def valid_language(cls, value):
        if value not in LANGUAGE_CODES:
            raise ValueError("Unsupported language")
        return value


class ChatBody(LanguageBody):
    message: str = Field(min_length=1, max_length=4000)
    consultation_id: uuid.UUID | None = None
    save_conversation: bool = False


class TTSBody(LanguageBody):
    text: str = Field(min_length=1, max_length=300)


class ConsentBody(CamelModel):
    save_conversation: bool
