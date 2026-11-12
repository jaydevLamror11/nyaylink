"""The advocate document vault. Files are encrypted by this API before they reach their final storage key.

Flow: POST /documents/upload-url -> the browser PUTs the file to "incoming/<uuid>" -> POST /documents/{id}/complete
(checks the real bytes, encrypts, moves it to "vault/<advocateId>/<documentId>"). Downloads are decrypted here and
streamed through the API; encrypted objects are never given out through presigned URLs.
Never log file names or contents: only ids appear in log lines.
"""
import asyncio
import logging
import uuid
from urllib.parse import quote

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy import delete, func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import current_advocate, parse_id, store_dep
from app.core.crypto import CryptoError, decrypt_file, encrypt_file
from app.core.db import get_session
from app.core.errors import AppError
from app.core.limits import MAX_FILE_BYTES, UPLOAD_URL_TTL_SECONDS
from app.core.storage import ObjectStore, StorageError
from app.models import AdvocateProfile, Document, Lead, User
from app.schemas.documents import DocumentOut, DocumentPatch, UploadUrlIn, UploadUrlOut
from app.services.filetypes import ALLOWED_TYPES, detect_mime, extension_matches

log = logging.getLogger("nyaylink.documents")
router = APIRouter(prefix="/documents", tags=["documents"])


def doc_out(d: Document) -> DocumentOut:
    return DocumentOut(
        id=str(d.id), name=d.file_name, category=d.category, note=d.note, size=d.size_bytes, mime_type=d.mime_type,
        lead_id=str(d.lead_id) if d.lead_id else None, added_at=d.created_at, updated_at=d.updated_at,
    )


async def _own(db: AsyncSession, user: User, raw_id: str, *, lock: bool = False, complete_only: bool = True) -> Document:
    """Other advocates' documents are indistinguishable from documents that do not exist."""
    stmt = select(Document).where(Document.id == parse_id(raw_id), Document.owner_user_id == user.id)
    if complete_only:
        stmt = stmt.where(Document.status == "complete")
    if lock:
        stmt = stmt.with_for_update()
    doc = (await db.execute(stmt)).scalar_one_or_none()
    if doc is None:
        raise AppError(404, "document_not_found", "Document not found.")
    return doc


async def _own_lead(db: AsyncSession, profile: AdvocateProfile, raw_id: str) -> uuid.UUID:
    try:
        lead_id = uuid.UUID(raw_id)
    except ValueError:
        raise AppError(404, "lead_not_found", "Lead not found.") from None
    found = (await db.execute(
        select(Lead.id).where(Lead.id == lead_id, Lead.advocate_id == profile.id)
    )).scalar_one_or_none()
    if found is None:
        raise AppError(404, "lead_not_found", "Lead not found.")
    return lead_id


def _storage_down() -> AppError:
    return AppError(502, "storage_unavailable", "File storage is temporarily unavailable. Please try again.")


@router.post("/upload-url", response_model=UploadUrlOut, status_code=201)
async def upload_url(
    body: UploadUrlIn, ctx=Depends(current_advocate), db: AsyncSession = Depends(get_session),
    store: ObjectStore = Depends(store_dep),
):
    user, profile = ctx
    if body.mime_type not in ALLOWED_TYPES or not extension_matches(body.file_name, body.mime_type):
        raise AppError(415, "file_type", "Only PDF, JPG, PNG and DOCX files can be added.")
    if body.size_bytes > MAX_FILE_BYTES:
        raise AppError(413, "file_too_large", f"Files can be up to {MAX_FILE_BYTES // 1024 // 1024} MB.")
    if profile.storage_used_bytes + body.size_bytes > profile.storage_quota_bytes:
        raise AppError(409, "vault_full", "Your vault is full. Delete something to add more.")
    lead_id = await _own_lead(db, profile, body.lead_id) if body.lead_id else None

    doc_id = uuid.uuid4()
    key = f"incoming/{uuid.uuid4()}"
    db.add(Document(
        id=doc_id, lead_id=lead_id, owner_user_id=user.id, uploaded_by=user.id, file_name=body.file_name,
        mime_type=body.mime_type, size_bytes=body.size_bytes, object_key=key, status="pending",
        category=body.category, note=body.note or None,
    ))
    await db.commit()
    return UploadUrlOut(
        document_id=str(doc_id), upload_url=store.presigned_put(key, body.mime_type, UPLOAD_URL_TTL_SECONDS),
        headers={"Content-Type": body.mime_type}, expires_in=UPLOAD_URL_TTL_SECONDS,
    )


async def _discard(db: AsyncSession, store: ObjectStore, doc_id: uuid.UUID, incoming: str, vault_key: str | None) -> None:
    """Best-effort clean-up after a failed upload: the incoming object, any vault object and the pending row."""
    for key in (incoming, vault_key):
        if key:
            try:
                await store.delete(key)
            except StorageError:
                log.warning("Could not delete an object of document %s; the cleanup job will retry", doc_id)
    try:
        await db.execute(delete(Document).where(Document.id == doc_id, Document.status == "pending"))
        await db.commit()
    except Exception:
        await db.rollback()
        log.warning("Could not delete the pending row of document %s", doc_id)


@router.post("/{document_id}/complete", response_model=DocumentOut, response_model_exclude_none=True)
async def complete(
    document_id: str, ctx=Depends(current_advocate), db: AsyncSession = Depends(get_session),
    store: ObjectStore = Depends(store_dep),
):
    user, profile = ctx
    doc = await _own(db, user, document_id, lock=True, complete_only=False)
    if doc.status == "complete":
        return doc_out(doc)  # completing twice is harmless
    doc_id, incoming, declared_mime, declared_size = doc.id, doc.object_key, doc.mime_type, doc.size_bytes
    vault_key = f"vault/{profile.id}/{doc_id}"
    wrote_vault = False
    try:
        real_size = await store.size_of(incoming)
        if real_size is None:
            raise AppError(400, "upload_missing", "The file was not received. Please add it again.")
        if real_size > MAX_FILE_BYTES:
            raise AppError(413, "file_too_large", f"Files can be up to {MAX_FILE_BYTES // 1024 // 1024} MB.")
        if real_size == 0 or real_size > declared_size:
            raise AppError(422, "size_mismatch", "The uploaded file does not match its declared size.")
        data = await store.get(incoming, MAX_FILE_BYTES)
        if detect_mime(data) != declared_mime:
            raise AppError(415, "file_type", "The file's contents do not match its type.")
        encrypted = await asyncio.to_thread(encrypt_file, data, str(doc_id))
        await store.put(vault_key, encrypted.blob)
        wrote_vault = True
        # Atomic check-and-add so two completions at once cannot exceed the quota.
        res = await db.execute(
            update(AdvocateProfile)
            .where(AdvocateProfile.id == profile.id,
                   AdvocateProfile.storage_used_bytes + len(data) <= AdvocateProfile.storage_quota_bytes)
            .values(storage_used_bytes=AdvocateProfile.storage_used_bytes + len(data))
        )
        if res.rowcount == 0:
            raise AppError(409, "vault_full", "Your vault is full. Delete something to add more.")
        doc.object_key = vault_key
        doc.encrypted_data_key = encrypted.wrapped_key
        doc.size_bytes = len(data)
        doc.status = "complete"
        await db.commit()
    except Exception as exc:
        await db.rollback()
        await _discard(db, store, doc_id, incoming, vault_key if wrote_vault else None)
        if isinstance(exc, AppError):
            raise
        if isinstance(exc, StorageError):
            log.warning("Storage failed while completing document %s (%s)", doc_id, exc)
            raise _storage_down() from None
        raise
    try:
        await store.delete(incoming)
    except StorageError:
        log.warning("Could not delete the incoming object of document %s; the cleanup job will remove it", doc_id)
    await db.refresh(doc)
    return doc_out(doc)


@router.get("", response_model=list[DocumentOut], response_model_exclude_none=True)
async def list_documents(
    lead_id: str | None = Query(default=None, alias="leadId", max_length=64), ctx=Depends(current_advocate), db: AsyncSession = Depends(get_session)
):
    """Listed from the database, never from the bucket."""
    user, profile = ctx
    stmt = select(Document).where(Document.owner_user_id == user.id, Document.status == "complete")
    if lead_id is not None:
        stmt = stmt.where(Document.lead_id == await _own_lead(db, profile, lead_id))
    rows = (await db.execute(stmt.order_by(Document.created_at.desc(), Document.id))).scalars().all()
    return [doc_out(d) for d in rows]


def _content_disposition(name: str) -> str:
    ascii_name = "".join(c if 32 <= ord(c) < 127 and c not in '"\\;' else "_" for c in name) or "document"
    return f"attachment; filename=\"{ascii_name}\"; filename*=UTF-8''{quote(name, safe='')}"


@router.get("/{document_id}/download")
async def download(
    document_id: str, ctx=Depends(current_advocate), db: AsyncSession = Depends(get_session),
    store: ObjectStore = Depends(store_dep),
):
    user, _ = ctx
    doc = await _own(db, user, document_id)
    try:
        blob = await store.get(doc.object_key, MAX_FILE_BYTES + 64)
    except StorageError:
        raise _storage_down() from None
    try:
        plain = await asyncio.to_thread(decrypt_file, blob, doc.encrypted_data_key or "", str(doc.id))
    except CryptoError:
        log.error("Document %s could not be decrypted", doc.id)
        raise AppError(500, "internal_error", "This document could not be opened.") from None
    return Response(
        content=plain, media_type=doc.mime_type,
        headers={
            "Content-Disposition": _content_disposition(doc.file_name),
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
        },
    )


@router.patch("/{document_id}", response_model=DocumentOut, response_model_exclude_none=True)
async def update_document(
    document_id: str, body: DocumentPatch, ctx=Depends(current_advocate), db: AsyncSession = Depends(get_session)
):
    user, _ = ctx
    doc = await _own(db, user, document_id)
    fields = body.model_fields_set
    if "name" in fields and body.name:
        doc.file_name = body.name
    if "category" in fields and body.category:
        doc.category = body.category
    if "note" in fields:
        doc.note = body.note or None
    doc.updated_at = func.now()
    await db.commit()
    await db.refresh(doc)
    return doc_out(doc)


@router.delete("/{document_id}", status_code=204)
async def delete_document(
    document_id: str, ctx=Depends(current_advocate), db: AsyncSession = Depends(get_session),
    store: ObjectStore = Depends(store_dep),
):
    user, profile = ctx
    doc = await _own(db, user, document_id, lock=True, complete_only=False)
    doc_id, key, was_complete, size = doc.id, doc.object_key, doc.status == "complete", doc.size_bytes
    try:
        await store.delete(key)
    except StorageError:
        raise _storage_down() from None
    await db.execute(delete(Document).where(Document.id == doc_id))
    if was_complete:
        await db.execute(
            update(AdvocateProfile).where(AdvocateProfile.id == profile.id)
            .values(storage_used_bytes=func.greatest(AdvocateProfile.storage_used_bytes - size, 0))
        )
    await db.commit()
    return Response(status_code=204)
