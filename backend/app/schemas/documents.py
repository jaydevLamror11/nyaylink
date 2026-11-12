import re

from pydantic import Field, field_validator

from app.core.limits import DOCUMENT_CATEGORIES
from app.schemas.base import CamelModel, IstDateTime

_CONTROL = re.compile(r"[\x00-\x1f\x7f]")


class UploadUrlIn(CamelModel):
    lead_id: str | None = Field(default=None, max_length=64)
    file_name: str = Field(min_length=1, max_length=200)
    mime_type: str = Field(max_length=120)
    size_bytes: int = Field(ge=1)
    category: str = "other"
    note: str | None = Field(default=None, max_length=300)

    @field_validator("file_name")
    @classmethod
    def _name(cls, v: str) -> str:
        if _CONTROL.search(v) or "/" in v or "\\" in v:
            raise ValueError("Enter a valid file name.")
        return v

    @field_validator("category")
    @classmethod
    def _category(cls, v: str) -> str:
        if v not in DOCUMENT_CATEGORIES:
            raise ValueError("Choose a valid category.")
        return v


class UploadUrlOut(CamelModel):
    document_id: str
    upload_url: str
    method: str = "PUT"
    headers: dict[str, str]
    expires_in: int


class DocumentPatch(CamelModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    category: str | None = None
    note: str | None = Field(default=None, max_length=300)

    @field_validator("name")
    @classmethod
    def _name(cls, v):
        if v is not None and (_CONTROL.search(v) or "/" in v or "\\" in v):
            raise ValueError("Enter a valid file name.")
        return v

    @field_validator("category")
    @classmethod
    def _category(cls, v):
        if v is not None and v not in DOCUMENT_CATEGORIES:
            raise ValueError("Choose a valid category.")
        return v


class ShareIn(CamelModel):
    lead_id: str = Field(max_length=64)


class DocumentOut(CamelModel):
    """types.ts VaultDocument, plus leadId."""

    id: str
    name: str
    category: str
    note: str | None = None
    size: int
    mime_type: str
    lead_id: str | None = None
    # Clients only: the leads this document is shared with.
    shared_with: list[str] | None = None
    added_at: IstDateTime
    updated_at: IstDateTime
