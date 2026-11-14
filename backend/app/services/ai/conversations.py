"""Unsaved content lives only in bounded, expiring process memory, never Redis or object storage."""
import asyncio
import hashlib
import hmac
import secrets
import time
import uuid
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone

from fastapi import Request, Response
from sqlalchemy import delete, select

from app.core.errors import AppError
from app.models import Consultation, ConsultationTurn

COOKIE = "anonymous_session"
SESSION_TTL = 3600


def session_id(request: Request, response: Response, settings) -> str:
    if not settings.jwt_secret:
        raise AppError(503, "service_unavailable", "AI sessions are not configured.")
    cookie = request.cookies.get(COOKIE, "")
    sid, _, signature = cookie.partition(".")
    expected = hmac.new(settings.jwt_secret.encode(), sid.encode(), hashlib.sha256).hexdigest()
    if len(sid) != 32 or not hmac.compare_digest(expected, signature):
        sid = secrets.token_hex(16)
        signature = hmac.new(settings.jwt_secret.encode(), sid.encode(), hashlib.sha256).hexdigest()
    # Session cookie: no persistent max-age. In-memory content has a separate idle TTL.
    response.set_cookie(COOKIE, f"{sid}.{signature}", httponly=True, secure=settings.cookie_secure,
                        samesite="lax", domain=settings.cookie_domain, path="/")
    return sid


@dataclass
class Conversation:
    id: uuid.UUID
    sid: str
    language: str
    user_id: uuid.UUID | None = None
    turns: list[dict] = field(default_factory=list)
    intake: dict | None = None
    model: str | None = None
    saved: bool = False
    expires: float = field(default_factory=lambda: time.monotonic() + SESSION_TTL)
    delete_after: datetime | None = None
    lock: asyncio.Lock = field(default_factory=asyncio.Lock)

    def check_owner(self, sid, user):
        if self.user_id is not None:
            allowed = user is not None and self.user_id == user.id
        else:
            allowed = hmac.compare_digest(self.sid, sid)
        if not allowed:
            raise AppError(404, "not_found", "Conversation not found.")


class ConversationStore:
    def __init__(self):
        self.items: dict[uuid.UUID, Conversation] = {}
        self.load_lock = asyncio.Lock()

    def purge(self, wall_now=None):
        now = time.monotonic()
        wall_now = wall_now or datetime.now(timezone.utc)
        for key, item in list(self.items.items()):
            due = item.delete_after is not None and item.delete_after <= wall_now
            if (item.expires <= now or due) and not item.lock.locked():
                del self.items[key]

    async def get(self, cid, sid, user, language, db, now):
        # One cache entry per id even when two requests reload a saved session together.
        async with self.load_lock:
            return await self._get(cid, sid, user, language, db, now)

    async def _get(self, cid, sid, user, language, db, now):
        self.purge(now)
        if cid is None:
            if len(self.items) >= 1000:
                raise AppError(503, "ai_unavailable", "Please try again shortly.")
            item = Conversation(uuid.uuid4(), sid, language, user.id if user else None)
        else:
            item = self.items.get(cid)
            if item is None:
                if len(self.items) >= 1000:
                    raise AppError(503, "ai_unavailable", "Please try again shortly.")
                row = await db.get(Consultation, cid)
                if row is None or row.delete_after is None or row.delete_after <= now:
                    raise AppError(404, "not_found", "Conversation not found.")
                item = Conversation(row.id, row.anonymous_session_id or "", row.language, row.user_id,
                                    intake=row.intake, model=row.llm_model, saved=True, delete_after=row.delete_after)
                item.check_owner(sid, user)
                turns = (await db.execute(select(ConsultationTurn).where(ConsultationTurn.consultation_id == cid)
                                          .order_by(ConsultationTurn.created_at, ConsultationTurn.id))).scalars().all()
                item.turns = [{"role": t.role, "content": t.text} for t in turns][-80:]
            item.check_owner(sid, user)
            if item.delete_after is not None and item.delete_after <= now:
                raise AppError(404, "not_found", "Conversation not found.")
        if item.user_id is None and user:
            item.user_id = user.id
            if item.saved:
                row = await db.get(Consultation, item.id)
                if row is not None:
                    row.user_id = user.id
                    await db.commit()
        item.expires = time.monotonic() + SESSION_TTL
        self.items[item.id] = item
        return item


async def persist(item: Conversation, save: bool, db, now: datetime):
    """Explicit consent creates/updates rows; revocation immediately deletes rows and their turns."""
    if not save:
        if item.saved:
            await db.execute(delete(Consultation).where(Consultation.id == item.id))
            await db.commit()
        item.saved, item.delete_after = False, None
        return
    row = await db.get(Consultation, item.id)
    if row is None:
        row = Consultation(id=item.id, anonymous_session_id=item.sid, language=item.language,
                           user_id=item.user_id, consent_store_audio=False, delete_after=now + timedelta(days=30))
        db.add(row)
    row.user_id, row.language, row.intake, row.llm_model = item.user_id, item.language, item.intake, item.model
    await db.execute(delete(ConsultationTurn).where(ConsultationTurn.consultation_id == item.id))
    await db.flush()
    for i, turn in enumerate(item.turns):
        db.add(ConsultationTurn(consultation_id=item.id, role=turn["role"], text=turn["content"],
                               created_at=now + timedelta(microseconds=i)))
    await db.commit()
    item.saved, item.delete_after = True, row.delete_after
