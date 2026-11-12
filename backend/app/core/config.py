"""Application settings, read from environment variables only."""
import logging
from functools import lru_cache
from typing import Literal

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
    "frontend_origin",
    "cookie_domain",
    "google_oauth_client_id",
)

# The demo code every checkout of this repo knows; it must never be the production code.
_PUBLIC_DEMO_CODE = "123456"

log = logging.getLogger("nyaylink.config")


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
            if not self.frontend_origin.startswith("https://"):
                raise ValueError("FRONTEND_ORIGIN must be an https:// URL in production")
        return self

    @property
    def is_production(self) -> bool:
        return self.environment == "production"

    @property
    def cookie_secure(self) -> bool:
        """Secure cookies everywhere except development over plain http."""
        return not (self.is_development and self.frontend_origin.startswith("http://"))

    @property
    def is_development(self) -> bool:
        return self.environment == "development"

    @property
    def admin_email_set(self) -> frozenset[str]:
        return frozenset(e.strip().lower() for e in self.admin_emails.split(",") if e.strip())

    @property
    def cors_origins(self) -> list[str]:
        origins = [self.frontend_origin.rstrip("/")]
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
