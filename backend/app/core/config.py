"""Application settings, read from environment variables only."""
import logging
from functools import lru_cache
from typing import Literal
from urllib.parse import urlparse

from pydantic import Field, ValidationError, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_REQUIRED_IN_PRODUCTION = (
    "database_url",
    "jwt_secret",
    "file_encryption_key",
    "storage_endpoint_url",
    "storage_access_key_id",
    "storage_secret_access_key",
    "upstash_redis_rest_url",
    "upstash_redis_rest_token",
    "cleanup_secret",
    "internal_api_secret",
    "frontend_origin",
    "cookie_domain",
    "google_oauth_client_id",
)

# The demo code every checkout of this repo knows; it must never be the production code.
_PUBLIC_DEMO_CODE = "123456"

log = logging.getLogger("nyaylink.config")


def _is_https_origin(origin: str) -> bool:
    """https://host[:port] and nothing else (no path, query or fragment)."""
    u = urlparse(origin)
    return u.scheme == "https" and bool(u.hostname) and u.path in ("", "/") and not u.query and not u.fragment and not u.params


class ConfigError(RuntimeError):
    """Startup refused because of a bad setting. The message names settings, never their values."""


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore", case_sensitive=False, env_ignore_empty=True)

    environment: Literal["development", "production"] = "development"

    database_url: str | None = None
    database_url_direct: str | None = None

    storage_endpoint_url: str | None = None
    storage_region: str = "auto"
    storage_access_key_id: str | None = None
    storage_secret_access_key: str | None = None
    storage_bucket_documents: str = "documents"
    storage_bucket_audio: str = "audio"

    upstash_redis_rest_url: str | None = None
    upstash_redis_rest_token: str | None = None

    jwt_secret: str | None = None
    file_encryption_key: str | None = None
    cleanup_secret: str | None = None
    # Shared with the Next.js server (never a NEXT_PUBLIC_ variable). Requests that carry it may name the real visitor in X-Client-IP.
    internal_api_secret: str | None = None
    groq_api_key: str | None = None
    groq_llm_models: str = "openai/gpt-oss-120b,qwen/qwen3.8-27b,openai/gpt-oss-20b"
    groq_stt_model: str = "whisper-large-v3"
    sarvam_api_key: str | None = None
    sarvam_stt_enabled: bool = True
    sarvam_tts_enabled: bool = True
    sarvam_llm_enabled: bool = False
    # An API key alone does not establish that workspace training is disabled.
    sarvam_training_opt_out_confirmed: bool = False
    sarvam_stt_model: str = "saaras:v4"
    sarvam_tts_model: str = "bulbul:v3"
    sarvam_llm_model: str = "sarvam-105b"
    ai_reply_tokens: int = Field(default=2048, ge=512, le=4096)
    ai_context_chars: int = Field(default=16000, ge=4000, le=24000)
    admin_emails: str = ""

    google_oauth_client_id: str | None = None

    otp_demo_mode: bool = False
    otp_demo_code: str = "123456"

    frontend_origin: str = "http://localhost:3000"
    cookie_domain: str | None = Field(default=None)
    api_root_path: str = ""

    session_ttl_days: int = 7

    # How many reverse proxies (Render, the Replit proxy, ...) sit in front of the API and append to
    # X-Forwarded-For. 0 means "trust no header; use the socket address".
    trusted_proxy_count: int = Field(default=1, ge=0, le=5)

    @model_validator(mode="after")
    def _check(self) -> "Settings":
        self.cookie_domain = self.cookie_domain or None
        root = self.api_root_path.strip().strip("/")
        self.api_root_path = f"/{root}" if root else ""
        if self.environment == "production":
            missing = [n.upper() for n in _REQUIRED_IN_PRODUCTION if not getattr(self, n)]
            if missing:
                raise ValueError(f"Missing required settings in production: {', '.join(missing)}")
            if self.otp_demo_mode and (not self.otp_demo_code.strip() or self.otp_demo_code.strip() == _PUBLIC_DEMO_CODE):
                raise ValueError("OTP_DEMO_MODE is on in production, so OTP_DEMO_CODE must be set to a secret code (not empty or the public default)")
            if not self.frontend_origins or not all(_is_https_origin(o) for o in self.frontend_origins):
                raise ValueError("FRONTEND_ORIGIN must be one or more comma-separated https:// origins in production")
        return self

    @property
    def is_production(self) -> bool:
        return self.environment == "production"

    @property
    def frontend_origins(self) -> list[str]:
        """FRONTEND_ORIGIN is one origin or a comma-separated list; every one is allowed by CORS."""
        return list(dict.fromkeys(o.strip().rstrip("/") for o in self.frontend_origin.split(",") if o.strip()))

    @property
    def primary_origin(self) -> str:
        """The first origin: used for links the API sends (such as password reset)."""
        return (self.frontend_origins or ["http://localhost:3000"])[0]

    @property
    def cookie_secure(self) -> bool:
        """Secure cookies everywhere except development over plain http."""
        return not (self.is_development and self.primary_origin.startswith("http://"))

    @property
    def is_development(self) -> bool:
        return self.environment == "development"

    @property
    def admin_email_set(self) -> frozenset[str]:
        return frozenset(e.strip().lower() for e in self.admin_emails.split(",") if e.strip())

    @property
    def cors_origins(self) -> list[str]:
        origins = list(self.frontend_origins)
        if self.is_development and "http://localhost:3000" not in origins:
            origins.append("http://localhost:3000")
        return origins


@lru_cache
def get_settings() -> Settings:
    try:
        return Settings()
    except ValidationError as exc:
        # pydantic's own message would echo the raw input (which holds secrets); report the reasons only.
        reasons = "; ".join(str(e["msg"]).removeprefix("Value error, ") for e in exc.errors())
        log.error("Refusing to start: %s", reasons)
        raise ConfigError(f"Invalid settings: {reasons}") from None
