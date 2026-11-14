import datetime as dt
import io
import json
import uuid
import wave

import pytest
from sqlalchemy import func, select

from app.api.routes.ai import router_dep
from app.models import Consultation, ConsultationTurn, Lead
from app.services.ai.router import AIRouter
from app.services.ai.state import AIState
from tests.conftest import FIXED_NOW
from tests.helpers import INTAKE, booking_body, client_login, make_admin, make_advocate, sign_in_as, slot
from tests.test_ai_router import FakeProviders, settings


def events(response):
    result = []
    for block in response.text.split("\n\n"):
        lines = block.splitlines()
        if len(lines) == 2:
            result.append((lines[0][7:], json.loads(lines[1][6:])))
    return result


class ChatProviders(FakeProviders):
    def __init__(self):
        super().__init__()
        self.histories = []
        self.bad_intake = False

    async def chat(self, candidate, messages):
        self.histories.append(messages)
        self.calls.append(candidate.key)
        if self.bad_intake and len(self.histories) % 2:
            yield "यह सामान्य जानकारी है।<<<INTAKE>>>{invalid}"
        else:
            for chunk in ["यह सामान्य जानकारी है।", "<<<INT", "AKE>>>", json.dumps(INTAKE)]:
                yield chunk


@pytest.fixture
def providers(app, fake_redis):
    provider = ChatProviders()
    app.dependency_overrides[router_dep] = lambda: AIRouter(settings(), AIState(fake_redis), provider)
    return provider


async def ask(client, **extra):
    return await client.post("/ai/chat", json={"language": "hi-IN", "message": "PRIVATE CASE TEXT", **extra})


async def test_stream_only_reply_and_no_store_without_consent(client, sm, providers, fake_redis, caplog):
    response = await ask(client)
    assert response.status_code == 200
    assert response.headers["cache-control"] == "private, no-store"
    assert "HttpOnly" in response.headers["set-cookie"]
    output = events(response)
    assert output[0][0] == "meta" and [e for e, _ in output][-2:] == ["intake", "done"]
    assert ''.join(data["text"] for event, data in output if event == "token") == "यह सामान्य जानकारी है।"
    assert "<<<INTAKE>>>" not in response.text
    assert output[-2][1]["intake"]["category"] == INTAKE["category"]
    async with sm() as db:
        assert await db.scalar(select(func.count()).select_from(Consultation)) == 0
        assert await db.scalar(select(func.count()).select_from(ConsultationTurn)) == 0
    assert "PRIVATE CASE TEXT" not in str(fake_redis.store)
    assert "PRIVATE CASE TEXT" not in caplog.text


async def test_invalid_intake_retried_once_and_server_history_bounded(client, providers):
    providers.bad_intake = True
    response = await ask(client)
    output = events(response)
    cid = output[0][1]["consultationId"]
    assert len(providers.histories) == 2
    assert output[-2][1]["intake"] is not None
    providers.bad_intake = False
    for _ in range(5):
        await ask(client, consultationId=cid)
    history = providers.histories[-1]
    assert len(history) == 9  # immutable system prompt + selected language + 6 history messages + new question
    assert all(h["role"] != "system" for h in history[1:])
    assert all(h[0]["content"] == history[0]["content"] for h in providers.histories)


async def test_consent_save_revoke_delete_and_ownership(client, sm, new_client, app, providers):
    response = await ask(client, saveConversation=True)
    cid = events(response)[0][1]["consultationId"]
    async with sm() as db:
        saved = await db.get(Consultation, uuid.UUID(cid))
        assert saved.delete_after == FIXED_NOW + dt.timedelta(days=30)
        assert saved.consent_store_audio is False
        assert saved.intake is not None
        assert len((await db.scalars(select(ConsultationTurn))).all()) == 2
    other = await new_client()
    assert (await other.get(f"/ai/consultations/{cid}")).status_code == 404
    assert (await other.patch(f"/ai/consultations/{cid}/consent", json={"saveConversation": False})).status_code == 404
    app.state.ai_conversations.items.clear()  # saved sessions survive a worker restart
    assert (await client.get(f"/ai/consultations/{cid}")).status_code == 200
    assert (await client.patch(f"/ai/consultations/{cid}/consent", json={"saveConversation": False})).status_code == 200
    async with sm() as db:
        assert await db.scalar(select(func.count()).select_from(Consultation)) == 0
        assert await db.scalar(select(func.count()).select_from(ConsultationTurn)) == 0
    assert (await client.delete(f"/ai/consultations/{cid}")).status_code == 204
    assert (await client.get(f"/ai/consultations/{cid}")).status_code == 404


async def test_signed_in_conversation_is_owned_by_user(client, sm, providers, new_client):
    user_id = await client_login(client)
    response = await ask(client, saveConversation=True)
    cid = events(response)[0][1]["consultationId"]
    async with sm() as db:
        assert str((await db.get(Consultation, uuid.UUID(cid))).user_id) == user_id
    other = await new_client()
    other.cookies.set("anonymous_session", client.cookies.get("anonymous_session"))
    assert (await other.get(f"/ai/consultations/{cid}")).status_code == 404


async def test_anonymous_saved_chat_adopted_after_sign_in(client, sm, providers):
    response = await ask(client, saveConversation=True)
    cid = events(response)[0][1]["consultationId"]
    user = await client_login(client)
    assert (await client.get(f"/ai/consultations/{cid}")).status_code == 200
    async with sm() as db:
        assert str((await db.get(Consultation, uuid.UUID(cid))).user_id) == user


async def test_limits_validation_and_untrusted_internal_ip(client, providers, new_client):
    assert (await ask(client, message="x" * 4001)).status_code == 422
    for i in range(20):
        assert (await ask(client)).status_code == 200
    response = await ask(client)
    assert response.status_code == 429 and "सीमा" in response.json()["error"]["message"]
    other = await new_client()
    assert (await other.post("/ai/chat", json={"language": "hi-IN", "message": "x"},
                             headers={"X-Client-IP": "8.8.8.8", "X-Internal-Secret": "fake"})).status_code == 429


def wav(seconds=1):
    output = io.BytesIO()
    with wave.open(output, 'wb') as audio:
        audio.setnchannels(1)
        audio.setsampwidth(2)
        audio.setframerate(16000)
        audio.writeframes(b'\0\0' * (16000 * seconds))
    return output.getvalue()


async def test_audio_real_duration_and_no_audio_rows(client, sm, providers, fake_audio):
    headers = {"Content-Type": "audio/wav"}
    response = await client.post("/ai/stt?language=hi-IN", content=wav(), headers=headers)
    assert response.status_code == 200 and response.json()["text"] == "test-transcript"
    assert (await client.post("/ai/stt?language=hi-IN", content=wav(61), headers=headers)).status_code == 413
    assert (await client.post("/ai/stt?language=hi-IN", content=b"not wav", headers=headers)).status_code == 422
    assert (await client.post("/ai/stt?language=xx-IN", content=wav(), headers=headers)).status_code == 422
    async with sm() as db:
        assert await db.scalar(select(func.count()).select_from(ConsultationTurn)) == 0


async def test_tts_fallback_204_and_input_limit(client, providers):
    response = await client.post("/ai/tts", json={"language": "ur-IN", "text": "سلام"})
    assert response.status_code == 204
    assert (await client.post("/ai/tts", json={"language": "hi-IN", "text": "x" * 301})).status_code == 422


async def test_admin_requires_real_admin_even_in_development(client, providers):
    assert (await client.get("/admin/ai-status")).status_code == 401
    assert (await client.post("/admin/ai-status/reset-sarvam")).status_code == 401
    await client_login(client)
    assert (await client.get("/admin/ai-status")).status_code == 403


async def test_admin_status_counts_and_sarvam_reset(client, sm, providers, fake_redis):
    admin = await make_admin(sm)
    sign_in_as(client, admin, "admin")
    state = AIState(fake_redis)
    from app.services.ai.providers import candidates, ProviderError
    candidate = candidates(settings(), "stt")[0]
    await state.failure(candidate, ProviderError(429, exhausted=True))
    status = await client.get("/admin/ai-status")
    assert status.status_code == 200 and status.json()["sarvamExhausted"]
    assert all("requestsToday" in row for row in status.json()["providers"])
    assert (await client.post("/admin/ai-status/reset-sarvam")).json() == {"reset": True}
    assert not (await client.get("/admin/ai-status")).json()["sarvamExhausted"]


async def test_saved_list_owned_and_expired_memory_not_readable(client, sm, providers, app, new_client):
    await client_login(client)
    response = await ask(client, saveConversation=True)
    cid = events(response)[0][1]["consultationId"]
    saved = await client.get("/ai/consultations")
    assert [row["id"] for row in saved.json()] == [cid]
    stranger = await new_client()
    await client_login(stranger, phone="9765432109")
    assert (await stranger.get("/ai/consultations")).json() == []
    item = app.state.ai_conversations.items[uuid.UUID(cid)]
    item.delete_after = FIXED_NOW - dt.timedelta(seconds=1)
    async with sm() as db:
        row = await db.get(Consultation, uuid.UUID(cid))
        row.delete_after = item.delete_after
        await db.commit()
    assert (await client.get(f"/ai/consultations/{cid}")).status_code == 404


async def test_input_redacted_and_unrecoverable_intake_does_not_loop(client, providers):
    async def invalid(candidate, messages):
        providers.histories.append(messages)
        yield 'उत्तर<<<INTAKE>>>{broken}'
    providers.chat = invalid
    response = await ask(client, message="My phone is +91 9876543210 and email is person@example.com")
    assert len(providers.histories) == 2
    assert events(response)[-2] == ("intake", {"intake": None})
    assert "9876543210" not in str(providers.histories) and "person@example.com" not in str(providers.histories)


async def test_stt_and_tts_hourly_limits(client, providers):
    for _ in range(30):
        await client.post("/ai/stt?language=hi-IN", content=wav(), headers={"Content-Type": "audio/wav"})
    assert (await client.post("/ai/stt?language=hi-IN", content=wav(), headers={"Content-Type": "audio/wav"})).status_code == 429
    for _ in range(40):
        await client.post("/ai/tts", json={"language": "hi-IN", "text": "नमस्ते"})
    assert (await client.post("/ai/tts", json={"language": "hi-IN", "text": "नमस्ते"})).status_code == 429


async def test_booking_links_owned_server_intake_only_with_summary_consent(client, sm, providers):
    lawyer, *_ = await make_advocate(sm)
    response = await ask(client, saveConversation=True)
    cid = events(response)[0][1]["consultationId"]
    body = booking_body(lawyer, slot(1, 10), consultationId=cid, intake={"malicious": True})
    booking = await client.post("/bookings", json=body)
    assert booking.status_code == 201 and booking.json()["summaryShared"]
    async with sm() as db:
        row = await db.get(Consultation, uuid.UUID(cid))
        assert str(row.lead_id) == booking.json()["leadId"]
        assert (await db.get(Lead, row.lead_id)).intake == INTAKE
    no_consent = await client.post("/bookings", json=booking_body(lawyer, slot(1, 11), consultationId=cid,
                                                               consentShareSummary=False))
    assert no_consent.status_code == 201 and not no_consent.json()["summaryShared"]
