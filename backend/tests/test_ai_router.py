import logging
from types import SimpleNamespace

import httpx
import pytest

from app.core.config import Settings
from app.services.ai.intake import DELIMITER, ReplySplitter, parse_intake
from app.services.ai.providers import Candidate, HTTPProviders, ProviderError, check_response
from app.services.ai.router import AIRouter
from app.services.ai.state import AIState
from tests.conftest import FakeRedis


class MemoryRedis(FakeRedis):
    async def incrby(self, key, amount):
        self.store[key] = str(int(self.store.get(key, "0")) + amount)
        return int(self.store[key])


def settings(**kw):
    return Settings(_env_file=None, groq_api_key="fake", sarvam_api_key="fake",
                    sarvam_training_opt_out_confirmed=True, groq_llm_models="first,second", **kw)


class FakeProviders:
    def __init__(self):
        self.calls = []
        self.failed = set()
        self.exhausted = False

    async def chat(self, c, messages):
        self.calls.append(c.key)
        if c.model in self.failed:
            raise ProviderError(429, 137)
        yield "test-answer"

    async def transcribe(self, c, audio, language):
        self.calls.append(c.key)
        if c.provider == "sarvam" and self.exhausted:
            raise ProviderError(429, exhausted=True)
        return "test-transcript"

    async def synthesize(self, c, text, language):
        self.calls.append(c.key)
        return b"test-audio"


@pytest.mark.asyncio
async def test_fallback_retry_after_stickiness_and_safe_logs(caplog):
    state, fake = AIState(MemoryRedis()), FakeProviders()
    router = AIRouter(settings(), state, fake)
    fake.failed.add("first")
    conversation = SimpleNamespace(model=None)
    with caplog.at_level(logging.INFO, logger="nyaylink.ai"):
        assert "".join([s async for s in router.chat([{"content": "SECRET CASE"}], conversation)]) == "test-answer"
        assert conversation.model == "llm:groq:second"
        cooldown = await state.read("cooldown:llm:groq:first")
        assert cooldown["until"] > __import__('time').time() + 130
        await state.redis.delete("ai:v1:cooldown:llm:groq:first")
        await anext(router.chat([], conversation))
    assert fake.calls[-1] == "llm:groq:second"
    assert "SECRET CASE" not in caplog.text and "test-answer" not in caplog.text


@pytest.mark.asyncio
async def test_sarvam_exhaustion_falls_back_across_services_and_reset():
    state, fake = AIState(MemoryRedis()), FakeProviders()
    router = AIRouter(settings(), state, fake)
    fake.exhausted = True
    assert await router.stt(b"private-audio", "hi-IN", "session", 10) == "test-transcript"
    assert await state.exhausted()
    assert await router.tts("private-text", "hi-IN", "session") is None
    status = await state.status(__import__('app.services.ai.providers', fromlist=['candidates']).candidates(settings(), "stt"))
    assert status["sarvamExhausted"]
    assert status["providers"][0]["cooldownSeconds"] >= 86390
    await state.reset_sarvam(__import__('app.services.ai.providers', fromlist=['candidates']).candidates(settings(), "stt"))
    assert not await state.exhausted()


@pytest.mark.asyncio
async def test_daily_sarvam_caps():
    state, fake = AIState(MemoryRedis()), FakeProviders()
    router = AIRouter(settings(), state, fake)
    for _ in range(11):
        await router.stt(b"audio", "hi-IN", "session", 60)
    assert sum(c.startswith("stt:sarvam") for c in fake.calls) == 10
    assert fake.calls[-1].startswith("stt:groq")
    for _ in range(21):
        await router.tts("sentence", "hi-IN", "session")
    assert sum(c.startswith("tts:sarvam") for c in fake.calls) == 20


@pytest.mark.parametrize("body", ['{"error":{"type":"insufficient_quota_error"}}', 'Quota Exceeded', 'Insufficient credit'])
def test_credit_error_classification(body):
    with pytest.raises(ProviderError) as error:
        check_response(httpx.Response(429, text=body), "sarvam")
    assert error.value.exhausted


def test_splitter_at_every_delimiter_boundary():
    for cut in range(len(DELIMITER) + 1):
        splitter = ReplySplitter()
        visible = splitter.feed("Reply" + DELIMITER[:cut])
        visible += splitter.feed(DELIMITER[cut:] + '{"secret":true}')
        visible += splitter.finish()
        assert visible == "Reply"
        assert splitter.intake == '{"secret":true}'


def test_reply_word_cap_across_arbitrary_chunk_boundaries():
    from app.services.ai.intake import ReplyLimit
    text = ' '.join(f'word{i}' for i in range(240))
    for width in (1, 7, 5000):
        limiter = ReplyLimit()
        output = ''.join(limiter.feed(text[i:i+width]) for i in range(0, len(text), width))
        output += limiter.feed('', final=True)
        assert output.split() == text.split()[:180]


@pytest.mark.asyncio
async def test_adapter_contracts_and_disabled_privacy_gate():
    calls = []

    def respond(req):
        calls.append(req)
        if req.url.path.endswith("speech-to-text"):
            return httpx.Response(200, json={"transcript": "नमस्ते"})
        import base64
        return httpx.Response(200, json={"audios": [base64.b64encode(b"RIFF" + b"\0" * 4 + b"WAVE" + b"\0" * 32).decode()]})

    adapter = HTTPProviders(settings(), httpx.MockTransport(respond))
    await adapter.transcribe(Candidate("stt", "sarvam", "saaras:v4", True), b"audio", "hi-IN")
    assert b'name="mode"' not in calls[-1].content
    await adapter.transcribe(Candidate("stt", "sarvam", "saaras:v3", True), b"audio", "hi-IN")
    assert b'name="mode"' in calls[-1].content
    await adapter.synthesize(Candidate("tts", "sarvam", "bulbul:v3", True), "नमस्ते", "hi-IN")
    assert '"text"' in calls[-1].content.decode() and '"inputs"' not in calls[-1].content.decode()
    from app.services.ai.providers import candidates
    assert not candidates(Settings(_env_file=None, sarvam_api_key="fake"), "stt")[0].enabled


@pytest.mark.asyncio
async def test_backoff_doubles_to_15_minutes_and_timeout_fallback():
    import time
    state = AIState(MemoryRedis())
    candidate = Candidate("llm", "groq", "first", True)
    for expected in [60, 120, 240, 480, 900, 900]:
        await state.failure(candidate, ProviderError(504))
        cooldown = await state.read("cooldown:" + candidate.key)
        assert expected - 2 <= cooldown["until"] - time.time() <= expected


@pytest.mark.asyncio
async def test_partial_stream_failure_never_splices_fallback():
    fake = FakeProviders()
    async def broken(candidate, messages):
        fake.calls.append(candidate.key)
        yield 'partial reply'
        raise ProviderError(504)
    fake.chat = broken
    router = AIRouter(settings(), AIState(MemoryRedis()), fake)
    chunks = []
    with pytest.raises(ProviderError):
        async for chunk in router.chat([], SimpleNamespace(model=None)):
            chunks.append(chunk)
    assert chunks == ['partial reply'] and len(fake.calls) == 1
