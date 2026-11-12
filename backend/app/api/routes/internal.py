"""Scheduled maintenance, called by a cron job with the X-Cleanup-Secret header. Not for browsers."""
import hmac
import logging
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, Header
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import now_dep, settings_dep, store_dep
from app.core.config import Settings
from app.core.db import get_session
from app.core.errors import AppError
from app.core.limits import STALE_UPLOAD_SECONDS
from app.core.storage import ObjectStore, StorageError
from app.models import Document

log = logging.getLogger("nyaylink.cleanup")
router = APIRouter(prefix="/internal", tags=["internal"], include_in_schema=False)


@router.post("/cleanup")
async def cleanup(
    x_cleanup_secret: str | None = Header(default=None), settings: Settings = Depends(settings_dep),
    now: datetime = Depends(now_dep), db: AsyncSession = Depends(get_session), store: ObjectStore = Depends(store_dep),
) -> dict[str, int]:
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
    return {"pendingRowsDeleted": rows_deleted, "orphanObjectsDeleted": objects_deleted}
