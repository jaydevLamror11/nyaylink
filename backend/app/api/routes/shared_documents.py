"""Client documents shared with a lead, as seen by that lead's advocate. Read-only.

Access needs all of: the lead belongs to this advocate, the advocate has accepted it, and the client has shared
the document with that lead (and not unshared it since). Anything else is a 404, indistinguishable from "no such
document", so an advocate can never learn about a client's unshared files.
"""
from fastapi import APIRouter, Depends, Response
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import current_advocate, parse_id, store_dep
from app.core.db import get_session
from app.core.errors import AppError
from app.core.storage import ObjectStore
from app.models import AdvocateProfile, Document, DocumentShare, Lead, User
from app.schemas.documents import DocumentOut
from app.services.vault import decrypted_response

router = APIRouter(prefix="/leads", tags=["documents"])


async def _accepted_lead(db: AsyncSession, profile: AdvocateProfile, raw_id: str) -> Lead:
    lead = (await db.execute(
        select(Lead).where(Lead.id == parse_id(raw_id), Lead.advocate_id == profile.id, Lead.status == "accepted")
    )).scalar_one_or_none()
    if lead is None:
        raise AppError(404, "not_found", "Lead not found.")
    return lead


def _shared_stmt(lead: Lead):
    return (select(Document).join(DocumentShare, DocumentShare.document_id == Document.id)
            .where(DocumentShare.lead_id == lead.id, Document.status == "complete"))


@router.get("/{lead_id}/documents", response_model=list[DocumentOut], response_model_exclude_none=True)
async def lead_documents(lead_id: str, ctx: tuple[User, AdvocateProfile] = Depends(current_advocate),
                         db: AsyncSession = Depends(get_session)):
    lead = await _accepted_lead(db, ctx[1], lead_id)
    rows = (await db.execute(_shared_stmt(lead).order_by(Document.created_at.desc(), Document.id))).scalars().all()
    # The client's private note and category stay private.
    return [DocumentOut(id=str(d.id), name=d.file_name, category="other", size=d.size_bytes, mime_type=d.mime_type,
                        added_at=d.created_at, updated_at=d.updated_at) for d in rows]


@router.get("/{lead_id}/documents/{document_id}/download")
async def lead_document_download(
    lead_id: str, document_id: str, ctx: tuple[User, AdvocateProfile] = Depends(current_advocate),
    db: AsyncSession = Depends(get_session), store: ObjectStore = Depends(store_dep),
) -> Response:
    lead = await _accepted_lead(db, ctx[1], lead_id)
    doc = (await db.execute(_shared_stmt(lead).where(Document.id == parse_id(document_id)))).scalar_one_or_none()
    if doc is None:
        raise AppError(404, "document_not_found", "Document not found.")
    return await decrypted_response(doc, store)
