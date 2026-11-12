"""The advocate document vault. Files are encrypted by this API before they reach their final storage key.

Flow: POST /documents/upload-url -> the browser PUTs the file to "incoming/<uuid>" -> POST /documents/{id}/complete
(checks the real bytes, encrypts, moves it to "vault/<advocateId>/<documentId>"). Downloads are decrypted here and
streamed through the API; encrypted objects are never given out through presigned URLs.
Never log file names or contents: only ids appear in log lines.
"""
import asyncio
import logging
import uuid

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy import delete, func, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, parse_id, store_dep
from app.core.crypto import encrypt_file
from app.core.db import get_session
from app.core.errors import AppError
from app.core.limits import MAX_FILE_BYTES, UPLOAD_URL_TTL_SECONDS
from app.core.storage import ObjectStore, StorageError
from app.models import AdvocateProfile, Booking, Document, DocumentShare, Lead, User
from app.schemas.documents import DocumentOut, DocumentPatch, ShareIn, UploadUrlIn, UploadUrlOut
from app.services.filetypes import ALLOWED_TYPES, detect_mime, extension_matches
from app.services.vault import VaultOwner, decrypted_response, storage_down

log = logging.getLogger("nyaylink.documents")
router = APIRouter(prefix="/documents", tags=["documents"])


async def vault_owner(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_session)) -> VaultOwner:
    """Advocates and clients have a vault; admins do not."""
    if user.role == "advocate":
        profile = (await db.execute(select(AdvocateProfile).where(AdvocateProfile.user_id == user.id))).scalar_one_or_none()
        if profile is None:
            raise AppError(404, "not_found", "Advocate profile not found.")
        return VaultOwner(user, profile)
    if user.role == "client":
        return VaultOwner(user)
    raise AppError(403, "forbidden", "Documents are only available to advocates and clients.")


def doc_out(d: Document, shared_with: list[str] | None = None) -> DocumentOut:
    return DocumentOut(
        id=str(d.id), name=d.file_name, category=d.category, note=d.note, size=d.size_bytes, mime_type=d.mime_type,
        lead_id=str(d.lead_id) if d.lead_id else None, shared_with=shared_with,
        added_at=d.created_at, updated_at=d.updated_at,
    )


async def _shares(db: AsyncSession, docs: list[Document]) -> dict[uuid.UUID, list[str]]:
    """Lead ids each document is shared with (client documents only)."""
    ids = [d.id for d in docs]
    out: dict[uuid.UUID, list[str]] = {i: [] for i in ids}
    if ids:
        for doc_id, lead_id in (await db.execute(
            select(DocumentShare.document_id, DocumentShare.lead_id).where(DocumentShare.document_id.in_(ids))
            .order_by(DocumentShare.created_at)
        )).all():
            out[doc_id].append(str(lead_id))
    return out


async def _out(db: AsyncSession, owner: VaultOwner, doc: Document) -> DocumentOut:
    shared = None if owner.is_advocate else (await _shares(db, [doc]))[doc.id]
    return doc_out(doc, shared)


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


async def _own_lead(db: AsyncSession, owner: VaultOwner, raw_id: str) -> uuid.UUID:
    try:
        lead_id = uuid.UUID(raw_id)
    except ValueError:
        raise AppError(404, "lead_not_found", "Lead not found.") from None
    if owner.is_advocate:
        stmt = select(Lead.id).where(Lead.id == lead_id, Lead.advocate_id == owner.profile.id)
    else:  # a client's lead is the one created by their own booking
        stmt = (select(Lead.id).join(Booking, Booking.id == Lead.booking_id)
                .where(Lead.id == lead_id, Booking.client_user_id == owner.user.id))
    found = (await db.execute(stmt)).scalar_one_or_none()
    if found is None:
        raise AppError(404, "lead_not_found", "Lead not found.")
    return lead_id


@router.post("/upload-url", response_model=UploadUrlOut, status_code=201)
async def upload_url(
    body: UploadUrlIn, owner: VaultOwner = Depends(vault_owner), db: AsyncSession = Depends(get_session),
    store: ObjectStore = Depends(store_dep),
):
    user = owner.user
    owner.check_category(body.category)
    if body.mime_type not in ALLOWED_TYPES or not extension_matches(body.file_name, body.mime_type):
        raise AppError(415, "file_type", "Only PDF, JPG, PNG and DOCX files can be added.")
    if body.size_bytes > MAX_FILE_BYTES:
        raise AppError(413, "file_too_large", f"Files can be up to {MAX_FILE_BYTES // 1024 // 1024} MB.")
    if owner.used + body.size_bytes > owner.quota:
        raise AppError(409, "vault_full", "Your vault is full. Delete something to add more.")
    lead_id = None
    if body.lead_id:
        if not owner.is_advocate:  # clients share a document with a lead after uploading it (POST /documents/{id}/share)
            raise AppError(422, "validation_error", "Please check these fields: leadId.")
        lead_id = await _own_lead(db, owner, body.lead_id)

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
    document_id: str, owner: VaultOwner = Depends(vault_owner), db: AsyncSession = Depends(get_session),
    store: ObjectStore = Depends(store_dep),
):
    doc = await _own(db, owner.user, document_id, lock=True, complete_only=False)
    if doc.status == "complete":
        return await _out(db, owner, doc)  # completing twice is harmless
    doc_id, incoming, declared_mime, declared_size = doc.id, doc.object_key, doc.mime_type, doc.size_bytes
    vault_key = f"vault/{owner.owner_id}/{doc_id}"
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
        if not await owner.add_usage(db, len(data)):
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
            raise storage_down() from None
        raise
    try:
        await store.delete(incoming)
    except StorageError:
        log.warning("Could not delete the incoming object of document %s; the cleanup job will remove it", doc_id)
    await db.refresh(doc)
    return await _out(db, owner, doc)


@router.get("", response_model=list[DocumentOut], response_model_exclude_none=True)
async def list_documents(
    lead_id: str | None = Query(default=None, alias="leadId", max_length=64),
    owner: VaultOwner = Depends(vault_owner), db: AsyncSession = Depends(get_session),
):
    """Listed from the database, never from the bucket."""
    stmt = select(Document).where(Document.owner_user_id == owner.user.id, Document.status == "complete")
    if lead_id is not None:
        lid = await _own_lead(db, owner, lead_id)
        if owner.is_advocate:
            stmt = stmt.where(Document.lead_id == lid)
        else:  # a client's documents shared with that lead
            stmt = stmt.where(Document.id.in_(select(DocumentShare.document_id).where(DocumentShare.lead_id == lid)))
    rows = (await db.execute(stmt.order_by(Document.created_at.desc(), Document.id))).scalars().all()
    shares = None if owner.is_advocate else await _shares(db, list(rows))
    return [doc_out(d, shares[d.id] if shares is not None else None) for d in rows]


@router.get("/{document_id}/download")
async def download(
    document_id: str, owner: VaultOwner = Depends(vault_owner), db: AsyncSession = Depends(get_session),
    store: ObjectStore = Depends(store_dep),
):
    doc = await _own(db, owner.user, document_id)
    return await decrypted_response(doc, store)


@router.patch("/{document_id}", response_model=DocumentOut, response_model_exclude_none=True)
async def update_document(
    document_id: str, body: DocumentPatch, owner: VaultOwner = Depends(vault_owner),
    db: AsyncSession = Depends(get_session),
):
    doc = await _own(db, owner.user, document_id)
    owner.check_category(body.category)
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
    return await _out(db, owner, doc)


@router.delete("/{document_id}", status_code=204)
async def delete_document(
    document_id: str, owner: VaultOwner = Depends(vault_owner), db: AsyncSession = Depends(get_session),
    store: ObjectStore = Depends(store_dep),
):
    doc = await _own(db, owner.user, document_id, lock=True, complete_only=False)
    doc_id, key, was_complete, size = doc.id, doc.object_key, doc.status == "complete", doc.size_bytes
    try:
        await store.delete(key)
    except StorageError:
        raise storage_down() from None
    await db.execute(delete(Document).where(Document.id == doc_id))  # its shares go with it
    if was_complete:
        await owner.release_usage(db, size)
    await db.commit()
    return Response(status_code=204)


# ---- Sharing a client's document with one of their leads ------------------------------------------------
# The advocate of that lead can read it (never change it) only once they have accepted the lead.

def _clients_only(owner: VaultOwner) -> None:
    if owner.is_advocate:
        raise AppError(403, "forbidden", "Only clients can share documents.")


@router.post("/{document_id}/share", response_model=DocumentOut, response_model_exclude_none=True)
async def share_document(
    document_id: str, body: ShareIn, owner: VaultOwner = Depends(vault_owner), db: AsyncSession = Depends(get_session),
):
    _clients_only(owner)
    doc = await _own(db, owner.user, document_id)
    lead_id = await _own_lead(db, owner, body.lead_id)
    await db.execute(pg_insert(DocumentShare).values(document_id=doc.id, lead_id=lead_id).on_conflict_do_nothing())
    await db.commit()
    return await _out(db, owner, doc)


@router.delete("/{document_id}/share/{lead_id}", response_model=DocumentOut, response_model_exclude_none=True)
async def unshare_document(
    document_id: str, lead_id: str, owner: VaultOwner = Depends(vault_owner), db: AsyncSession = Depends(get_session),
):
    _clients_only(owner)
    doc = await _own(db, owner.user, document_id)
    await db.execute(delete(DocumentShare).where(
        DocumentShare.document_id == doc.id, DocumentShare.lead_id == parse_id(lead_id)))
    await db.commit()
    return await _out(db, owner, doc)
