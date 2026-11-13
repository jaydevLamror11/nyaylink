import pytest
from fastapi.testclient import TestClient
from pydantic import BaseModel

from app.core.config import Settings
from app.main import create_app


def client(**kw) -> TestClient:
    return TestClient(create_app(Settings(_env_file=None, **kw)), raise_server_exceptions=False)


def test_health_ok():
    r = client().get("/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok"}


def test_unknown_route_uses_error_shape():
    r = client().get("/nope")
    assert r.status_code == 404
    assert r.json() == {"error": {"code": "not_found", "message": "Not Found"}}


def test_api_root_path_prefixes_routes():
    c = client(api_root_path="v1/")
    assert c.get("/v1/health").status_code == 200
    assert c.get("/health").status_code == 404


def test_validation_error_does_not_echo_values():
    app = create_app(Settings(_env_file=None))

    class Body(BaseModel):
        phone: str

    @app.post("/echo")
    async def echo(b: Body):
        return b

    r = TestClient(app).post("/echo", json={"phone": 123456789})
    assert r.status_code == 422
    body = r.json()["error"]
    assert body["code"] == "validation_error"
    assert "123456789" not in body["message"]


def test_unhandled_error_is_generic():
    app = create_app(Settings(_env_file=None))

    @app.get("/boom")
    async def boom():
        raise RuntimeError("secret detail")

    r = TestClient(app, raise_server_exceptions=False).get("/boom")
    assert r.status_code == 500
    assert "secret" not in r.text
    assert r.json()["error"]["code"] == "internal_error"


def test_production_requires_settings():
    with pytest.raises(ValueError):
        Settings(_env_file=None, environment="production")


def test_cors_allows_frontend_origin_with_credentials():
    r = client(frontend_origin="http://localhost:3000").options(
        "/health", headers={"Origin": "http://localhost:3000", "Access-Control-Request-Method": "GET"}
    )
    assert r.headers["access-control-allow-origin"] == "http://localhost:3000"
    assert r.headers["access-control-allow-credentials"] == "true"


def test_health_touches_no_database_redis_or_storage():
    # No dependency overrides and no DATABASE_URL, UPSTASH_* or STORAGE_* here: any call to them would fail.
    app = create_app(Settings(_env_file=None))
    from app.api.routes.health import health
    import inspect
    assert not inspect.signature(health).parameters  # nothing is injected into /health
    assert TestClient(app).get("/health").json() == {"status": "ok"}


def test_api_docs_exist_only_in_development():
    dev = client(environment="development")
    assert dev.get("/docs").status_code == 200 and dev.get("/openapi.json").status_code == 200
    prod = TestClient(create_app(Settings(
        _env_file=None, environment="production", frontend_origin="https://www.nyay.link", cookie_domain=".nyay.link",
        database_url="x", jwt_secret="x", file_encryption_key="x", storage_endpoint_url="x", storage_access_key_id="x",
        storage_secret_access_key="x", upstash_redis_rest_url="x", upstash_redis_rest_token="x", cleanup_secret="x", internal_api_secret="x",
        google_oauth_client_id="g", otp_demo_mode=False,
    )), raise_server_exceptions=False)
    for path in ("/docs", "/openapi.json", "/redoc"):
        assert prod.get(path).status_code == 404, path


def test_dev_seed_refuses_outside_development(monkeypatch, capsys):
    import asyncio
    from scripts import seed_dev
    for value in (None, "", "production", "Development "):
        if value is None:
            monkeypatch.delenv("ENVIRONMENT", raising=False)
        else:
            monkeypatch.setenv("ENVIRONMENT", value)
        assert asyncio.run(seed_dev.main()) == 1
    assert "Refusing" in capsys.readouterr().out


def test_production_cors_is_the_frontend_only():
    s = Settings(
        _env_file=None, environment="production", frontend_origin="https://www.nyay.link", cookie_domain=".nyay.link",
        database_url="x", jwt_secret="x", file_encryption_key="x", storage_endpoint_url="x", storage_access_key_id="x",
        storage_secret_access_key="x", upstash_redis_rest_url="x", upstash_redis_rest_token="x", cleanup_secret="x", internal_api_secret="x",
        google_oauth_client_id="g", otp_demo_mode=False,
    )
    assert s.cors_origins == ["https://www.nyay.link"]


def test_cors_allows_each_listed_origin_and_no_other():
    c = client(frontend_origin="http://localhost:3000,http://localhost:3001")
    for origin, allowed in (("http://localhost:3000", True), ("http://localhost:3001", True), ("http://evil.example", False)):
        r = c.options("/health", headers={"Origin": origin, "Access-Control-Request-Method": "GET"})
        assert (r.headers.get("access-control-allow-origin") == origin) is allowed, origin


def test_access_log_has_method_path_status_duration_and_never_the_query(caplog):
    import logging
    caplog.set_level(logging.INFO)
    c = client()
    assert c.get("/health?secret=hunter2&query=my+landlord").status_code == 200
    assert c.get("/nope?token=abc123").status_code == 404
    lines = [r.getMessage() for r in caplog.records if r.name == "nyaylink.access"]
    import re
    assert len(lines) == 2
    assert re.fullmatch(r"GET /health 200 \d+ms", lines[0]) and re.fullmatch(r"GET /nope 404 \d+ms", lines[1])
    text = caplog.text
    for leaked in ("hunter2", "landlord", "abc123", "?", "testclient", "127.0.0.1"):
        assert leaked not in "\n".join(lines), leaked


def test_access_log_records_a_500_and_uvicorns_own_access_log_is_off(caplog):
    import logging
    app = create_app(Settings(_env_file=None))

    @app.get("/boom2")
    async def boom():
        raise RuntimeError("x")

    caplog.set_level(logging.INFO)
    assert TestClient(app, raise_server_exceptions=False).get("/boom2?a=1").status_code == 500
    assert [r.getMessage()[:15] for r in caplog.records if r.name == "nyaylink.access"] == ["GET /boom2 500 "]
    uv = logging.getLogger("uvicorn.access")
    assert uv.disabled and not uv.propagate
