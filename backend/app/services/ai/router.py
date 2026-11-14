"""Ordered failover. Never splice two model answers after output has reached a citizen."""
import asyncio
import logging
import time
from collections.abc import AsyncIterator

from app.core.config import Settings
from app.services.ai.providers import HTTPProviders, ProviderError, candidates
from app.services.ai.state import AIState, day_key, fingerprint

log = logging.getLogger("nyaylink.ai")


class AIRouter:
    def __init__(self, settings: Settings, state: AIState, providers=None):
        self.settings, self.state = settings, state
        self.providers = providers or HTTPProviders(settings)

    async def available(self, service: str, sticky: str | None = None):
        options = candidates(self.settings, service)
        if sticky:
            options.sort(key=lambda c: c.key != sticky)
        for candidate in options:
            if candidate.enabled and not await self.state.cooling(candidate):
                yield candidate

    async def attempt(self, candidate):
        await self.state.count(f"requests:{day_key()}:{candidate.key}", ttl=172800)

    def log(self, candidate, status, started):
        log.info("provider=%s model=%s status=%s latency_ms=%d", candidate.provider, candidate.model,
                 status, round((time.monotonic() - started) * 1000))

    async def chat(self, messages: list[dict], conversation) -> AsyncIterator[str]:
        async for candidate in self.available("llm", conversation.model):
            started, emitted, size = time.monotonic(), False, 0
            await self.attempt(candidate)
            try:
                async for chunk in self.providers.chat(candidate, messages):
                    size += len(chunk)
                    if size > 24000:
                        raise ProviderError(502)
                    emitted = True
                    yield chunk
                if not emitted:
                    raise ProviderError(502)
                conversation.model = candidate.key
                await self.state.success(candidate)
                self.log(candidate, 200, started)
                return
            except ProviderError as error:
                await self.state.failure(candidate, error)
                self.log(candidate, error.status, started)
                if emitted:
                    raise
            except asyncio.CancelledError:
                self.log(candidate, 499, started)
                raise
        raise ProviderError()

    async def stt(self, audio: bytes, language: str, session: str, seconds: int):
        async for candidate in self.available("stt"):
            if candidate.provider == "sarvam":
                # Reserve before the call, atomically, so concurrent requests cannot overspend the cap.
                used = await self.state.count(f"stt-seconds:{day_key()}:{fingerprint(session)}", seconds, 172800)
                if used > 600:
                    continue
            started = time.monotonic()
            await self.attempt(candidate)
            try:
                result = await self.providers.transcribe(candidate, audio, language)
                await self.state.success(candidate)
                self.log(candidate, 200, started)
                return result
            except ProviderError as error:
                await self.state.failure(candidate, error)
                self.log(candidate, error.status, started)
        raise ProviderError()

    async def tts(self, text: str, language: str, session: str):
        if language == "ur-IN":
            return None
        async for candidate in self.available("tts"):
            used = await self.state.count(f"tts-sentences:{day_key()}:{fingerprint(session)}", ttl=172800)
            if used > 20:
                return None
            started = time.monotonic()
            await self.attempt(candidate)
            try:
                result = await self.providers.synthesize(candidate, text, language)
                await self.state.success(candidate)
                self.log(candidate, 200, started)
                return result
            except ProviderError as error:
                await self.state.failure(candidate, error)
                self.log(candidate, error.status, started)
        return None
