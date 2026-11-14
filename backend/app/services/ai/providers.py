"""Thin httpx adapters. Error bodies are classified, never logged or returned to clients."""
import base64
import json
import math
import time
from collections.abc import AsyncIterator
from dataclasses import dataclass
from email.utils import parsedate_to_datetime

import httpx

from app.core.config import Settings


class ProviderError(Exception):
    def __init__(self, status: int = 503, retry_after: float | None = None, exhausted: bool = False):
        super().__init__("AI provider unavailable")
        self.status, self.retry_after, self.exhausted = status, retry_after, exhausted


def check_response(response: httpx.Response, provider: str) -> None:
    if response.is_success:
        return
    body = response.text[:8000].lower()
    exhausted = provider == "sarvam" and (
        response.status_code == 402 or "insufficient_quota_error" in body or
        response.status_code in (402, 403, 429) and any(
            word in body for word in ("quota exceeded", "insufficient", "credit", "quota_exceeded")
        )
    )
    retry = response.headers.get("retry-after")
    seconds = None
    if retry:
        try:
            seconds = max(1, float(retry))
        except ValueError:
            try:
                seconds = max(1, parsedate_to_datetime(retry).timestamp() - time.time())
            except (ValueError, TypeError, OverflowError):
                pass
    if seconds is not None and not math.isfinite(seconds):
        seconds = None
    raise ProviderError(response.status_code, seconds, exhausted)


@dataclass(frozen=True)
class Candidate:
    service: str
    provider: str
    model: str
    enabled: bool

    @property
    def key(self) -> str:
        return f"{self.service}:{self.provider}:{self.model}"


def candidates(settings: Settings, service: str) -> list[Candidate]:
    sarvam = bool(settings.sarvam_api_key and settings.sarvam_training_opt_out_confirmed)
    if service == "llm":
        models = list(dict.fromkeys(m.strip() for m in settings.groq_llm_models.split(",") if m.strip()))
        return [Candidate(service, "groq", m, bool(settings.groq_api_key)) for m in models] + [
            Candidate(service, "sarvam", settings.sarvam_llm_model, sarvam and settings.sarvam_llm_enabled)
        ]
    if service == "stt":
        return [Candidate(service, "sarvam", settings.sarvam_stt_model, sarvam and settings.sarvam_stt_enabled),
                Candidate(service, "groq", settings.groq_stt_model, bool(settings.groq_api_key))]
    return [Candidate(service, "sarvam", settings.sarvam_tts_model, sarvam and settings.sarvam_tts_enabled)]


class HTTPProviders:
    def __init__(self, settings: Settings, transport=None):
        self.settings = settings
        self.transport = transport

    def client(self):
        return httpx.AsyncClient(timeout=httpx.Timeout(45, connect=10), transport=self.transport)

    async def chat(self, candidate: Candidate, messages: list[dict]) -> AsyncIterator[str]:
        s = self.settings
        if candidate.provider == "groq":
            url = "https://api.groq.com/openai/v1/chat/completions"
            headers = {"Authorization": f"Bearer {s.groq_api_key}"}
            body = {"model": candidate.model, "messages": messages, "stream": True,
                    "max_completion_tokens": s.ai_reply_tokens, "temperature": 0.2}
            if candidate.model.startswith("openai/gpt-oss"):
                body.update(reasoning_effort="low", include_reasoning=False)
            elif candidate.model.startswith("qwen/"):
                body.update(reasoning_effort="none", reasoning_format="hidden")
        else:
            url = "https://api.sarvam.ai/v1/chat/completions"
            headers = {"api-subscription-key": s.sarvam_api_key or ""}
            body = {"model": candidate.model, "messages": messages, "stream": True,
                    "max_tokens": s.ai_reply_tokens, "temperature": 0.2}
        try:
            async with self.client() as client, client.stream("POST", url, headers=headers, json=body) as response:
                if not response.is_success:
                    await response.aread()
                    check_response(response, candidate.provider)
                finished = False
                async for line in response.aiter_lines():
                    if not line.startswith("data:"):
                        continue
                    raw = line[5:].strip()
                    if raw == "[DONE]":
                        finished = True
                        break
                    try:
                        packet = json.loads(raw)
                        choices = packet.get("choices") or []
                        if not choices:
                            continue
                        choice = choices[0]
                        if choice.get("finish_reason") == "length":
                            raise ProviderError(502)
                        if choice.get("finish_reason"):
                            finished = True
                        content = choice.get("delta", {}).get("content")
                        if content:
                            if not isinstance(content, str):
                                raise ProviderError(502)
                            yield content
                    except (ValueError, TypeError, KeyError, AttributeError):
                        raise ProviderError(502) from None
                if not finished:
                    raise ProviderError(502)
        except httpx.HTTPError:
            raise ProviderError(504) from None

    async def transcribe(self, candidate: Candidate, audio: bytes, language: str) -> str:
        if candidate.provider == "sarvam":
            url = "https://api.sarvam.ai/speech-to-text"
            headers = {"api-subscription-key": self.settings.sarvam_api_key or ""}
            data = {"model": candidate.model, "language_code": "od-IN" if language == "or-IN" else language}
            if candidate.model == "saaras:v3":
                data["mode"] = "transcribe"
            field = "transcript"
        else:
            url = "https://api.groq.com/openai/v1/audio/transcriptions"
            headers = {"Authorization": f"Bearer {self.settings.groq_api_key}"}
            data = {"model": candidate.model, "language": language.split("-")[0], "response_format": "json"}
            field = "text"
        try:
            async with self.client() as client:
                response = await client.post(url, headers=headers, data=data,
                                             files={"file": ("recording.wav", audio, "audio/wav")})
            check_response(response, candidate.provider)
            value = response.json().get(field)
            if not isinstance(value, str) or not value.strip():
                raise ProviderError(502)
            return value.strip()[:4000]
        except (httpx.HTTPError, ValueError, TypeError, AttributeError):
            raise ProviderError(504) from None

    async def synthesize(self, candidate: Candidate, text: str, language: str) -> bytes:
        # Bulbul v3 best-practices speaker table; Urdu is unsupported and uses browser synthesis.
        speakers = {"hi-IN": "shubh", "en-IN": "ratan", "ta-IN": "ishita", "te-IN": "shubh",
                    "bn-IN": "rehan", "gu-IN": "ratan", "kn-IN": "shubh", "ml-IN": "shubh",
                    "mr-IN": "ratan", "pa-IN": "mani", "or-IN": "shubh"}
        if language not in speakers:
            raise ProviderError(422)
        body = {"text": text, "language_code": "od-IN" if language == "or-IN" else language,
                "model": candidate.model, "speech_sample_rate": 16000, "output_audio_codec": "wav"}
        if candidate.model == "bulbul:v3":
            body["speaker"] = speakers[language]
        try:
            async with self.client() as client:
                response = await client.post("https://api.sarvam.ai/text-to-speech", json=body,
                                             headers={"api-subscription-key": self.settings.sarvam_api_key or ""})
            check_response(response, candidate.provider)
            audio = base64.b64decode(response.json()["audios"][0], validate=True)
            if not audio.startswith(b"RIFF") or audio[8:12] != b"WAVE" or len(audio) < 44 or len(audio) > 4 * 1024 * 1024:
                raise ProviderError(502)
            return audio
        except (httpx.HTTPError, ValueError, KeyError, IndexError, TypeError):
            raise ProviderError(502) from None
