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
