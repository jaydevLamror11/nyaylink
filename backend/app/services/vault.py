"""Shared pieces of the document vault: who owns a vault, its quota, and serving a decrypted file."""
import asyncio
import logging
import uuid
from dataclasses import dataclass
from urllib.parse import quote

from fastapi import Response
from sqlalchemy import func, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.crypto import CryptoError, decrypt_file
from app.core.errors import AppError
from app.core.limits import ADVOCATE_DOCUMENT_CATEGORIES, CLIENT_DOCUMENT_CATEGORIES, MAX_FILE_BYTES
from app.core.storage import ObjectStore, StorageError
from app.models import AdvocateProfile, Document, User

log = logging.getLogger("nyaylink.documents")


@dataclass
class VaultOwner:
    """An advocate (quota on the advocate profile) or a client (quota on the user)."""

    user: User
    profile: AdvocateProfile | None = None

    @property
    def is_advocate(self) -> bool:
        return self.profile is not None

    def check_category(self, category: str | None) -> None:
        allowed = ADVOCATE_DOCUMENT_CATEGORIES if self.profile else CLIENT_DOCUMENT_CATEGORIES
        if category is not None and category not in allowed:
            raise AppError(422, "validation_error", "Please check these fields: category.")

    @property
    def owner_id(self) -> uuid.UUID:
        """The id used in the object key: vault/<owner_id>/<documentId>."""
        return self.profile.id if self.profile else self.user.id

    @property
    def used(self) -> int:
        return (self.profile or self.user).storage_used_bytes

    @property
    def quota(self) -> int:
        return (self.profile or self.user).storage_quota_bytes

    async def add_usage(self, db: AsyncSession, n: int) -> bool:
        """Atomic check-and-add, so two completions at once cannot exceed the quota."""
        model = AdvocateProfile if self.profile else User
        row_id = self.owner_id
        res = await db.execute(
            update(model).where(model.id == row_id, model.storage_used_bytes + n <= model.storage_quota_bytes)
            .values(storage_used_bytes=model.storage_used_bytes + n)
        )
        return res.rowcount == 1

    async def release_usage(self, db: AsyncSession, n: int) -> None:
        model = AdvocateProfile if self.profile else User
        await db.execute(
            update(model).where(model.id == self.owner_id)
            .values(storage_used_bytes=func.greatest(model.storage_used_bytes - n, 0))
        )


def storage_down() -> AppError:
    return AppError(502, "storage_unavailable", "File storage is temporarily unavailable. Please try again.")


def content_disposition(name: str) -> str:
    ascii_name = "".join(c if 32 <= ord(c) < 127 and c not in '"\\;' else "_" for c in name) or "document"
    return f"attachment; filename=\"{ascii_name}\"; filename*=UTF-8''{quote(name, safe='')}"


async def decrypted_response(doc: Document, store: ObjectStore) -> Response:
    """The decrypted file, sent through the API. Encrypted objects are never served by URL."""
    try:
        blob = await store.get(doc.object_key, MAX_FILE_BYTES + 64)
    except StorageError:
        raise storage_down() from None
    try:
        plain = await asyncio.to_thread(decrypt_file, blob, doc.encrypted_data_key or "", str(doc.id))
    except CryptoError:
        log.error("Document %s could not be decrypted", doc.id)
        raise AppError(500, "internal_error", "This document could not be opened.") from None
    return Response(
        content=plain, media_type=doc.mime_type,
        headers={
            "Content-Disposition": content_disposition(doc.file_name),
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
        },
    )
