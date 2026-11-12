"""Scheduled maintenance, called by a cron job with the X-Cleanup-Secret header. Not for browsers."""
import hmac
import logging
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, Header
from sqlalchemy import delete, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import audio_store_dep, now_dep, settings_dep, store_dep
from app.core.config import Settings
from app.core.db import get_session
from app.core.errors import AppError
from app.core.limits import STALE_UPLOAD_SECONDS
from app.core.storage import ObjectStore, StorageError
from app.models import Booking, Consultation, ConsultationTurn, Document, PasswordResetToken

log = logging.getLogger("nyaylink.cleanup")
router = APIRouter(prefix="/internal", tags=["internal"], include_in_schema=False)


@router.post("/cleanup")
async def cleanup(
    x_cleanup_secret: str | None = Header(default=None), settings: Settings = Depends(settings_dep),
    now: datetime = Depends(now_dep), db: AsyncSession = Depends(get_session), store: ObjectStore = Depends(store_dep),
    audio: ObjectStore = Depends(audio_store_dep),
) -> dict[str, int]:
    """Daily housekeeping. Safe to run any number of times; answers with counts only.

    Removes: stale incoming/ uploads (rows and objects), consultation records and audio past `delete_after`,
    expired password-reset tokens, and expired booking confirmation tokens.
    """
    if not settings.cleanup_secret:
        raise AppError(503, "service_unavailable", "Cleanup is not configured.")
    if not x_cleanup_secret or not hmac.compare_digest(x_cleanup_secret.encode(), settings.cleanup_secret.encode()):
        raise AppError(403, "forbidden", "Not allowed.")

    cutoff = now - timedelta(seconds=STALE_UPLOAD_SECONDS)
    # 1. Pending uploads that were never completed: the incoming object and the row.
    stale = (await db.execute(
        select(Document.id, Document.object_key).where(Document.status == "pending", Document.created_at < cutoff)
    )).all()
    rows_deleted = 0
    for doc_id, key in stale:
        try:
            await store.delete(key)
        except StorageError:
            log.warning("Could not delete a stale incoming object; will retry next run")
            continue
        await db.execute(delete(Document).where(Document.id == doc_id, Document.status == "pending"))
        rows_deleted += 1
    await db.commit()
    # 2. Orphans: old incoming/ objects that have no pending row any more.
    objects_deleted = 0
    try:
        for key in await store.list_older_than("incoming/", cutoff):
            await store.delete(key)
            objects_deleted += 1
    except StorageError:
        log.warning("Could not sweep the incoming/ prefix; will retry next run")

    # 3. Consultations past delete_after: the audio objects first, then the records (turns cascade). A consultation
    # whose audio could not be deleted is kept and retried on the next run, so no recording is ever orphaned.
    consultations_deleted = audio_deleted = 0
    due = (await db.execute(
        select(Consultation.id).where(Consultation.delete_after.is_not(None), Consultation.delete_after < now)
    )).scalars().all()
    for cid in due:
        keys = (await db.execute(
            select(ConsultationTurn.audio_object_key).where(
                ConsultationTurn.consultation_id == cid, ConsultationTurn.audio_object_key.is_not(None)
            )
        )).scalars().all()
        try:
            for key in keys:
                await audio.delete(key)
        except StorageError:
            log.warning("Could not delete consultation audio; will retry next run")
            continue
        audio_deleted += len(keys)
        await db.execute(delete(Consultation).where(Consultation.id == cid))
        consultations_deleted += 1
    await db.commit()

    # 4. Expired password-reset tokens.
    reset = await db.execute(delete(PasswordResetToken).where(PasswordResetToken.expires_at < now))
    # 5. Expired booking confirmation tokens: clear the hash so the link can never work again.
    confirm = await db.execute(
        update(Booking).where(Booking.confirmation_expires_at.is_not(None), Booking.confirmation_expires_at < now)
        .values(confirmation_token_hash=None, confirmation_expires_at=None)
    )
    await db.commit()
    return {
        "pendingRowsDeleted": rows_deleted, "orphanObjectsDeleted": objects_deleted,
        "consultationsDeleted": consultations_deleted, "consultationAudioDeleted": audio_deleted,
        "passwordResetTokensDeleted": reset.rowcount or 0, "confirmationTokensCleared": confirm.rowcount or 0,
    }
