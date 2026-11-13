import pytest
from botocore.config import Config

from app.core import storage
from app.core.config import Settings
from app.core.db import to_asyncpg_url
from app.core.security import create_token, decode_token, hash_password, verify_password


def test_asyncpg_url_translation():
    url, ssl = to_asyncpg_url("postgresql://u:p@h.neon.tech/db?sslmode=require&channel_binding=require")
    assert url == "postgresql+asyncpg://u:p@h.neon.tech/db"
    assert ssl is True
    url, ssl = to_asyncpg_url("postgresql+asyncpg://u:p@h/db?ssl=require")
    assert url == "postgresql+asyncpg://u:p@h/db" and ssl is True
    assert to_asyncpg_url("postgresql://u:p@h/db")[1] is False


def test_empty_env_values_are_unset(monkeypatch):
    monkeypatch.setenv("ENVIRONMENT", "")
    monkeypatch.setenv("COOKIE_DOMAIN", "")
    s = Settings(_env_file=None)
    assert s.environment == "development" and s.cookie_domain is None


def test_development_cors_includes_localhost():
    s = Settings(_env_file=None, frontend_origin="https://www.nyay.link")
    assert s.cors_origins == ["https://www.nyay.link", "http://localhost:3000"]


def test_production_cors_is_frontend_only():
    s = Settings(
        _env_file=None, environment="production", frontend_origin="https://www.nyay.link/",
        cookie_domain=".nyay.link", otp_demo_mode=False, database_url="x", jwt_secret="x", file_encryption_key="x",
        storage_endpoint_url="x", storage_access_key_id="x", storage_secret_access_key="x",
        upstash_redis_rest_url="x", upstash_redis_rest_token="x", cleanup_secret="x", internal_api_secret="x",
        google_oauth_client_id="x.apps.googleusercontent.com",
    )
    assert s.cors_origins == ["https://www.nyay.link"]


PROD = dict(
    otp_demo_mode=False,
    _env_file=None, environment="production", frontend_origin="https://www.nyay.link", cookie_domain=".nyay.link",
    database_url="x", jwt_secret="x", file_encryption_key="x", storage_endpoint_url="x", storage_access_key_id="x",
    storage_secret_access_key="x", upstash_redis_rest_url="x", upstash_redis_rest_token="x", cleanup_secret="x",
    internal_api_secret="x", google_oauth_client_id="x.apps.googleusercontent.com",
)


def _refused(**over):
    from pydantic import ValidationError
    with pytest.raises(ValidationError) as e:
        Settings(**{**PROD, **over})
    return str(e.value)


def test_production_boots_with_a_complete_safe_configuration():
    assert Settings(**PROD).is_production
    # Demo OTP is allowed in production only with a secret code.
    assert Settings(**{**PROD, "otp_demo_mode": True, "otp_demo_code": "482913"}).otp_demo_mode


def test_production_refuses_unsafe_settings():
    assert "OTP_DEMO_CODE" in _refused(otp_demo_mode=True, otp_demo_code="123456")  # the public default code
    assert "OTP_DEMO_CODE" in _refused(otp_demo_mode=True, otp_demo_code="123456")
    assert "OTP_DEMO_CODE" in _refused(otp_demo_mode=True, otp_demo_code="  ")
    assert "COOKIE_DOMAIN" in _refused(cookie_domain=None)
    assert "FRONTEND_ORIGIN" in _refused(frontend_origin="http://www.nyay.link")
    assert "GOOGLE_OAUTH_CLIENT_ID" in _refused(google_oauth_client_id=None)
    assert "INTERNAL_API_SECRET" in _refused(internal_api_secret=None)


def test_a_refused_start_reports_names_never_values(monkeypatch, caplog):
    import logging
    from app.core.config import ConfigError, get_settings
    for k in ("ENVIRONMENT", "DATABASE_URL", "JWT_SECRET", "FILE_ENCRYPTION_KEY", "CLEANUP_SECRET"):
        monkeypatch.delenv(k, raising=False)
    monkeypatch.setenv("ENVIRONMENT", "production")
    monkeypatch.setenv("JWT_SECRET", "super-secret-jwt-value-9f3")
    monkeypatch.setenv("DATABASE_URL", "postgresql://user:hunter2pw@host/db")
    monkeypatch.setenv("FRONTEND_ORIGIN", "http://insecure.example")
    for k, v in {"FILE_ENCRYPTION_KEY": "k", "CLEANUP_SECRET": "c", "INTERNAL_API_SECRET": "i", "COOKIE_DOMAIN": ".example", "GOOGLE_OAUTH_CLIENT_ID": "g",
                 "STORAGE_ENDPOINT_URL": "e", "STORAGE_ACCESS_KEY_ID": "a", "STORAGE_SECRET_ACCESS_KEY": "s",
                 "UPSTASH_REDIS_REST_URL": "u", "UPSTASH_REDIS_REST_TOKEN": "t", "OTP_DEMO_MODE": "false"}.items():
        monkeypatch.setenv(k, v)
    get_settings.cache_clear()
    caplog.set_level(logging.INFO)
    with pytest.raises(ConfigError) as e:
        get_settings()
    out = str(e.value) + caplog.text
    assert "FRONTEND_ORIGIN" in out
    for secret in ("super-secret-jwt-value-9f3", "hunter2pw"):
        assert secret not in out


def test_password_and_token_roundtrip(monkeypatch):
    monkeypatch.setenv("JWT_SECRET", "test-secret-test-secret-test-secret")
    from app.core.config import get_settings
    get_settings.cache_clear()
    try:
        h = hash_password("correct horse")
        assert verify_password(h, "correct horse") and not verify_password(h, "wrong")
        assert not verify_password("not-a-hash", "x")
        t = create_token({"sub": "u1"}, 60)
        assert decode_token(t)["sub"] == "u1"
        assert decode_token(t + "x") is None
        assert decode_token(create_token({"sub": "u1"}, -10)) is None
    finally:
        get_settings.cache_clear()


def test_storage_client_config_and_presign(monkeypatch):
    monkeypatch.setenv("STORAGE_ENDPOINT_URL", "https://storage.example.com")
    monkeypatch.setenv("STORAGE_ACCESS_KEY_ID", "AKIDEXAMPLE")
    monkeypatch.setenv("STORAGE_SECRET_ACCESS_KEY", "secret")
    monkeypatch.setenv("STORAGE_REGION", "ap-southeast-1")
    from app.core.config import get_settings
    get_settings.cache_clear(); storage.get_s3_client.cache_clear()
    try:
        c = storage.get_s3_client()
        cfg: Config = c.meta.config
        assert cfg.s3["addressing_style"] == "path"
        assert cfg.signature_version == "s3v4"
        assert cfg.request_checksum_calculation == "when_required"
        put = storage.presigned_put("documents", "u1/a.pdf", "application/pdf")
        assert put.startswith("https://storage.example.com/documents/u1/a.pdf?")
        assert "X-Amz-Expires=600" in put
        get = storage.presigned_get("documents", "u1/a.pdf", 'we"ird.pdf')
        assert "X-Amz-Expires=300" in get and "attachment" in get
    finally:
        get_settings.cache_clear(); storage.get_s3_client.cache_clear()


def test_missing_storage_settings_fail_loudly(monkeypatch):
    for k in ("STORAGE_ENDPOINT_URL", "STORAGE_ACCESS_KEY_ID", "STORAGE_SECRET_ACCESS_KEY"):
        monkeypatch.delenv(k, raising=False)
    from app.core.config import get_settings
    get_settings.cache_clear(); storage.get_s3_client.cache_clear()
    try:
        with pytest.raises(RuntimeError):
            storage.get_s3_client()
    finally:
        get_settings.cache_clear()


def test_database_url_is_parsed_explicitly(monkeypatch):
    from app.core.db import make_engine, parse_database_url
    monkeypatch.setenv("PGPORT", "1")
    monkeypatch.setenv("PGHOST", "evil.example")
    monkeypatch.setenv("PGSSLMODE", "disable")
    t = parse_database_url("postgresql://us%40er:p%3Aw@ep-x.neon.tech/neondb?sslmode=require&channel_binding=require")
    assert (t.host, t.port, t.user, t.password, t.database, t.ssl) == ("ep-x.neon.tech", 5432, "us@er", "p:w", "neondb", True)
    t = parse_database_url("postgresql+asyncpg://test@127.0.0.1:5544/nyaytest")
    assert (t.port, t.password, t.ssl) == (5544, "", False)
    engine = make_engine("postgresql://u:p@h.neon.tech:6543/db?sslmode=require")
    args = engine.dialect.create_connect_args(engine.url)[1]
    assert (args["host"], args["port"], args["database"]) == ("h.neon.tech", 6543, "db")
    import pytest
    with pytest.raises(RuntimeError):
        parse_database_url("mysql://u@h/db")
    with pytest.raises(RuntimeError):
        parse_database_url("postgresql://u@h")


def test_dev_seed_covers_the_agreed_spread():
    from collections import Counter
    from app.core.cities import state_for_city
    from app.core.constants import BAR_COUNCIL_CODES, LANGUAGE_CODES
    from app.models.enums import CATEGORIES, CONSULT_MODES
    from scripts.seed_dev import SAMPLE_ADVOCATES as ads, slugify

    assert len(ads) == 20 and len({slugify(a["name"], a["city"]) for a in ads}) == 20
    areas = Counter(x for a in ads for x in a["areas"])
    assert all(areas[c] >= 2 for c in CATEGORIES), areas
    assert {l for a in ads for l in a["langs"]} == LANGUAGE_CODES
    near_kanpur_lucknow = [a for a in ads if a["city"] in ("Kanpur", "Lucknow", "Unnao")
                           and "property" in a["areas"] and "hi-IN" in a["langs"]]
    assert len(near_kanpur_lucknow) >= 3
    for city in ("New Delhi", "Hyderabad", "Chennai", "Chandigarh", "Kolkata"):  # the frontend mock's cities
        assert any(a["city"] == city for a in ads)
    for a in ads:
        assert a["bar"] in BAR_COUNCIL_CODES and set(a["modes"]) <= set(CONSULT_MODES)
        assert state_for_city(a["city"]) in (a["state"], None) or a["city"] == "Chandigarh"


def test_frontend_origin_accepts_a_comma_separated_list():
    s = Settings(**{**PROD, "frontend_origin": " https://www.nyay.link/, https://nyay.link ,https://preview.nyay.link,https://nyay.link"})
    assert s.frontend_origins == ["https://www.nyay.link", "https://nyay.link", "https://preview.nyay.link"]
    assert s.primary_origin == "https://www.nyay.link" and s.cors_origins == s.frontend_origins
    assert Settings(_env_file=None).cors_origins == ["http://localhost:3000"]


def test_production_requires_every_listed_origin_to_be_https():
    for bad in (
        "https://www.nyay.link,http://nyay.link", "http://www.nyay.link,https://nyay.link", "https://www.nyay.link,nyay.link",
        "https://www.nyay.link/app", "https://www.nyay.link?x=1", "*", "https://",
    ):
        assert "FRONTEND_ORIGIN" in _refused(frontend_origin=bad), bad
    assert "FRONTEND_ORIGIN" in _refused(frontend_origin=",")  # nothing usable
