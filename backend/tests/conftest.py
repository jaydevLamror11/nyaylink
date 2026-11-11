import os

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy import text

from app.api.deps import redis_dep
from app.core import db as dbmod
from app.core.config import get_settings
from app.core.db import get_session, make_engine
from app.main import create_app

TEST_DB = os.environ.get("TEST_DATABASE_URL")


class FakeRedis:
    """In-memory stand-in for the Upstash client (no TTL expiry; tests check keys instead)."""

    def __init__(self):
        self.store: dict[str, str] = {}
        self.ttl: dict[str, int] = {}

    async def get(self, key):
        return self.store.get(key)

    async def set(self, key, value, ex=None):
        self.store[key] = str(value)
        if ex:
            self.ttl[key] = ex

    async def delete(self, key):
        self.ttl.pop(key, None)
        return 1 if self.store.pop(key, None) is not None else 0

    async def incr(self, key):
        self.store[key] = str(int(self.store.get(key, "0")) + 1)
        return int(self.store[key])

    async def expire(self, key, seconds):
        self.ttl[key] = seconds
        return 1


@pytest.fixture(autouse=True)
def env(monkeypatch):
    for k, v in {
        "ENVIRONMENT": "development", "JWT_SECRET": "test-secret-test-secret-test-secret-123",
        "OTP_DEMO_MODE": "true", "OTP_DEMO_CODE": "123456", "FRONTEND_ORIGIN": "http://localhost:3000",
        "ADMIN_EMAILS": "boss@example.com", "GOOGLE_OAUTH_CLIENT_ID": "",
    }.items():
        monkeypatch.setenv(k, v)
    monkeypatch.delenv("COOKIE_DOMAIN", raising=False)
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


@pytest.fixture
def fake_redis():
    return FakeRedis()


@pytest_asyncio.fixture
async def app(fake_redis):
    if not TEST_DB:
        pytest.skip("TEST_DATABASE_URL not set (needs a migrated scratch Postgres)")
    engine = make_engine(TEST_DB, pooled=False)
    sessionmaker = dbmod.async_sessionmaker(engine, expire_on_commit=False)

    async def _session():
        async with sessionmaker() as s:
            yield s

    application = create_app()
    application.dependency_overrides[get_session] = _session
    application.dependency_overrides[redis_dep] = lambda: fake_redis
    yield application
    async with engine.begin() as conn:
        await conn.execute(text("TRUNCATE users CASCADE"))
    await engine.dispose()


@pytest_asyncio.fixture
async def client(app):
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        yield c
