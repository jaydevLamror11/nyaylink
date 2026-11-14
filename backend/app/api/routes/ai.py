"""Anonymous AI intake. No content in logs, Redis, HTTP caches, or object storage."""
import asyncio
import json
import uuid

from fastapi import APIRouter, Depends, Query, Request, Response
from fastapi.responses import StreamingResponse
from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import client_ip, now_dep, optional_user, redis_dep, require_admin, require_client, settings_dep
from app.core.config import Settings
from app.core.constants import LANGUAGE_CODES
from app.core.db import get_session
from app.core.errors import AppError
from app.core.redis import Redis, RedisError
from app.models import Consultation, User
from app.schemas.ai import ChatBody, ConsentBody, TTSBody
from app.services import ratelimit
from app.services.ai.audio import MAX_AUDIO_BYTES, duration_seconds
from app.services.ai.conversations import persist, session_id
from app.services.ai.intake import ReplyLimit, ReplySplitter, SYSTEM_PROMPT, parse_intake
from app.services.ai.messages import message
from app.services.ai.privacy import redact
from app.services.ai.providers import ProviderError, candidates
from app.services.ai.router import AIRouter
from app.services.ai.state import AIState, fingerprint

router = APIRouter(tags=["ai"])


def router_dep(settings: Settings = Depends(settings_dep), redis: Redis = Depends(redis_dep)):
    return AIRouter(settings, AIState(redis))


def anonymous_dep(request: Request, response: Response, settings: Settings = Depends(settings_dep)) -> str:
    return session_id(request, response, settings)


async def limited(request, router, sid, service, language):
    limit = {"chat": 20, "stt": 30, "tts": 40}[service]
    for kind, identifier in (("session", sid), ("ip", client_ip(request))):
        await ratelimit.hit(router.state.redis, f"rl:ai:{service}:{kind}:{fingerprint(identifier)}", limit, 3600,
                            message(language, limited=True))


def sse(event, data):
    return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"


@router.get("/ai/availability")
async def availability(sid=Depends(anonymous_dep), router=Depends(router_dep)):
    return {"chat": any(c.enabled for c in candidates(router.settings, "llm")), "voice": True}


@router.post("/ai/chat")
async def chat(body: ChatBody, request: Request, response: Response,
               sid=Depends(anonymous_dep), router=Depends(router_dep),
               db: AsyncSession = Depends(get_session), user: User | None = Depends(optional_user), now=Depends(now_dep)):
    await limited(request, router, sid, "chat", body.language)
    item = await request.app.state.ai_conversations.get(body.consultation_id, sid, user, body.language, db, now)
    if item.lock.locked():
        raise AppError(409, "conversation_busy", "Please wait for the current reply.")
    await item.lock.acquire()

    async def events():
        try:
            # Revocation must succeed before any more data is processed.
            if item.saved and not body.save_conversation:
                await persist(item, False, db, now)
            item.language = body.language
            yield sse("meta", {"consultationId": str(item.id)})
            history = item.turns[-6:] + [{"role": "user", "content": body.message}]
            remaining, trimmed = router.settings.ai_context_chars, []
            for turn in reversed(history):
                # A UTF-8 byte ceiling is conservative even for Indic scripts without a tokenizer package.
                encoded = redact(turn["content"]).encode("utf-8")[-remaining:]
                content = encoded.decode("utf-8", errors="ignore")
                if content:
                    trimmed.insert(0, {"role": turn["role"], "content": content})
                    remaining -= len(encoded)
                if remaining <= 0:
                    break
            messages = [{"role": "system", "content": SYSTEM_PROMPT},
                        {"role": "user", "content": f"Selected response language: {body.language}"}, *trimmed]
            splitter, limiter, visible = ReplySplitter(), ReplyLimit(), ""
            async for chunk in router.chat(messages, item):
                text = limiter.feed(splitter.feed(chunk))
                if text:
                    visible += text
                    yield sse("token", {"text": text})
            tail = limiter.feed(splitter.finish(), final=True)
            if tail:
                visible += tail
                yield sse("token", {"text": tail})
            intake = None
            try:
                intake = parse_intake(splitter.intake, body.language)
            except (ValueError, ValidationError):
                # One extraction retry, with the identical system prompt and bounded, redacted history.
                extraction = messages + [{"role": "assistant", "content": redact(visible)},
                                         {"role": "user", "content": "Extract the provisional intake now. Output only the raw intake JSON from the system instructions."}]
                try:
                    retry = "".join([chunk async for chunk in router.chat(extraction, item)])
                    intake = parse_intake(retry, body.language)
                except (ProviderError, ValueError, ValidationError):
                    pass
            item.turns = (item.turns + [{"role": "user", "content": body.message},
                                       {"role": "assistant", "content": visible}])[-80:]
            item.intake = intake.model_dump() if intake else None
            await persist(item, body.save_conversation, db, now)
            yield sse("intake", {"intake": item.intake})
            yield sse("done", {"consultationId": str(item.id), "saved": item.saved,
                               "deleteAfter": item.delete_after.isoformat() if item.delete_after else None})
        except (ProviderError, RedisError):
            yield sse("error", {"code": "ai_unavailable", "message": message(body.language)})
        except asyncio.CancelledError:
            raise
        except Exception:
            # DB/provider exceptions can include content in their repr; never render or log them.
            yield sse("error", {"code": "ai_unavailable", "message": message(body.language)})
        finally:
            item.lock.release()

    return StreamingResponse(events(), media_type="text/event-stream",
                             headers={"Cache-Control": "private, no-store", "X-Accel-Buffering": "no",
                                      "Set-Cookie": response.headers["set-cookie"]})


@router.post("/ai/stt")
async def stt(request: Request, language: str = Query(...), sid=Depends(anonymous_dep), router=Depends(router_dep)):
    if language not in LANGUAGE_CODES:
        raise AppError(422, "validation_error", "Please check these fields: language.")
    await limited(request, router, sid, "stt", language)
    if request.headers.get("content-type", "").split(";")[0] not in ("audio/wav", "audio/x-wav"):
        raise AppError(415, "invalid_audio", "Send one mono 16 kHz PCM WAV recording.")
    audio = bytearray()
    async for chunk in request.stream():
        if len(audio) + len(chunk) > MAX_AUDIO_BYTES:
            raise AppError(413, "audio_too_large", "Record at most 60 seconds.")
        audio.extend(chunk)
    seconds = duration_seconds(bytes(audio))
    try:
        return {"text": await router.stt(bytes(audio), language, sid, seconds)}
    except ProviderError:
        raise AppError(503, "ai_unavailable", message(language)) from None


@router.post("/ai/tts")
async def tts(body: TTSBody, request: Request, response: Response, sid=Depends(anonymous_dep), router=Depends(router_dep)):
    await limited(request, router, sid, "tts", body.language)
    audio = await router.tts(redact(body.text), body.language, sid)
    if audio is None:
        return Response(status_code=204, headers={"Set-Cookie": response.headers["set-cookie"]})
    return Response(audio, media_type="audio/wav", headers={"Cache-Control": "private, no-store",
                                                           "Set-Cookie": response.headers["set-cookie"]})


@router.get("/ai/consultations")
async def saved_conversations(db: AsyncSession = Depends(get_session), user=Depends(require_client), now=Depends(now_dep)):
    rows = (await db.scalars(select(Consultation).where(Consultation.user_id == user.id,
            Consultation.delete_after > now).order_by(Consultation.created_at.desc()).limit(50))).all()
    return [{"id": str(row.id), "language": row.language, "summary": (row.intake or {}).get("summary_en", ""),
             "deleteAfter": row.delete_after.isoformat()} for row in rows]


@router.get("/ai/consultations/{cid}")
async def get_conversation(cid: uuid.UUID, request: Request, sid=Depends(anonymous_dep),
                           db: AsyncSession = Depends(get_session), user=Depends(optional_user), now=Depends(now_dep)):
    item = await request.app.state.ai_conversations.get(cid, sid, user, "hi-IN", db, now)
    return {"id": str(item.id), "language": item.language, "turns": item.turns, "intake": item.intake,
            "saved": item.saved, "deleteAfter": item.delete_after.isoformat() if item.delete_after else None}


@router.patch("/ai/consultations/{cid}/consent")
async def consent(cid: uuid.UUID, body: ConsentBody, request: Request, sid=Depends(anonymous_dep),
                  db: AsyncSession = Depends(get_session), user=Depends(optional_user), now=Depends(now_dep)):
    item = await request.app.state.ai_conversations.get(cid, sid, user, "hi-IN", db, now)
    async with item.lock:
        if request.app.state.ai_conversations.items.get(cid) is not item:
            raise AppError(404, "not_found", "Conversation not found.")
        await persist(item, body.save_conversation, db, now)
    return {"saved": item.saved}


@router.delete("/ai/consultations/{cid}", status_code=204)
async def delete_conversation(cid: uuid.UUID, request: Request, sid=Depends(anonymous_dep),
                              db: AsyncSession = Depends(get_session), user=Depends(optional_user), now=Depends(now_dep)):
    item = await request.app.state.ai_conversations.get(cid, sid, user, "hi-IN", db, now)
    async with item.lock:
        await persist(item, False, db, now)
        request.app.state.ai_conversations.items.pop(cid, None)


@router.get("/admin/ai-status", dependencies=[Depends(require_admin)])
async def status(router=Depends(router_dep)):
    result = await router.state.status([c for service in ("llm", "stt", "tts") for c in candidates(router.settings, service)])
    result["sarvamTrainingOptOutConfirmed"] = router.settings.sarvam_training_opt_out_confirmed
    return result


@router.post("/admin/ai-status/reset-sarvam", dependencies=[Depends(require_admin)])
async def reset_sarvam(router=Depends(router_dep)):
    await router.state.reset_sarvam([c for service in ("llm", "stt", "tts") for c in candidates(router.settings, service)])
    return {"reset": True}
