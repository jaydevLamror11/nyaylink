import datetime as dt
import os

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy import text

from app.api.deps import audio_store_dep, now_dep, redis_dep, store_dep
from app.core import db as dbmod
from app.core.config import Settings, get_settings
from app.core.db import get_session, make_engine
from app.core.storage import ObjectStore
from app.main import create_app
from tests.fakes import FakeS3

TEST_DB = os.environ.get("TEST_DATABASE_URL")
# Tuesday 2026-03-10, noon IST. API tests pin the clock here so slot maths is deterministic.
FIXED_NOW = dt.datetime(2026, 3, 10, 12, 0, tzinfo=dt.timezone(dt.timedelta(hours=5, minutes=30)))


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

    async def incrby(self, key, amount):
        self.store[key] = str(int(self.store.get(key, "0")) + amount)
        return int(self.store[key])

    async def expire(self, key, seconds):
        self.ttl[key] = seconds
        return 1


@pytest.fixture(autouse=True)
def env(monkeypatch):
    # Never load local credentials, even when pytest runs from backend/ beside a real .env.
    monkeypatch.setitem(Settings.model_config, "env_file", None)
    for k, v in {
        "ENVIRONMENT": "development", "JWT_SECRET": "test-secret-test-secret-test-secret-123",
        "OTP_DEMO_MODE": "true", "OTP_DEMO_CODE": "123456", "FRONTEND_ORIGIN": "http://localhost:3000",
        "ADMIN_EMAILS": "boss@example.com", "GOOGLE_OAUTH_CLIENT_ID": "",
        "FILE_ENCRYPTION_KEY": "test-file-encryption-key-not-a-real-secret", "CLEANUP_SECRET": "test-cleanup-secret",
        "GROQ_API_KEY": "", "SARVAM_API_KEY": "", "UPSTASH_REDIS_REST_URL": "", "UPSTASH_REDIS_REST_TOKEN": "",
    }.items():
        monkeypatch.setenv(k, v)
    monkeypatch.delenv("COOKIE_DOMAIN", raising=False)
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


@pytest.fixture
def fake_redis():
    return FakeRedis()


@pytest.fixture
def fake_s3():
    return FakeS3()


@pytest.fixture
def fake_audio():
    return FakeS3()


@pytest_asyncio.fixture
async def app(fake_redis, fake_s3, fake_audio):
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
    application.dependency_overrides[now_dep] = lambda: FIXED_NOW
    application.dependency_overrides[store_dep] = lambda: ObjectStore(fake_s3, "documents")
    application.dependency_overrides[audio_store_dep] = lambda: ObjectStore(fake_audio, "audio")
    application.state.sessionmaker = sessionmaker
    yield application
    async with engine.begin() as conn:
        await conn.execute(text("TRUNCATE users, consultations CASCADE"))
    await engine.dispose()


@pytest_asyncio.fixture
async def client(app):
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        yield c


@pytest_asyncio.fixture
async def sm(app):
    """Session factory for arranging data directly in the scratch database."""
    return app.state.sessionmaker


@pytest_asyncio.fixture
async def new_client(app):
    """Factory for extra HTTP clients with their own cookie jars (one per signed-in person)."""
    clients = []

    async def make():
        c = AsyncClient(transport=ASGITransport(app=app), base_url="http://test")
        clients.append(c)
        return c

    yield make
    for c in clients:
        await c.aclose()
