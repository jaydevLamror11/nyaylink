"""Async SQLAlchemy engine for Neon's pooled (PgBouncer, transaction mode) URL."""
from collections.abc import AsyncIterator
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import get_settings


def to_asyncpg_url(url: str) -> tuple[str, bool]:
    """Return (sqlalchemy asyncpg URL, needs_ssl).

    asyncpg takes `ssl`, not libpq's `sslmode`/`channel_binding`, so translate them.
    """
    parts = urlsplit(url)
    scheme = parts.scheme
    if scheme in ("postgres", "postgresql"):
        scheme = "postgresql+asyncpg"
    needs_ssl = False
    kept = []
    for k, v in parse_qsl(parts.query, keep_blank_values=True):
        if k == "sslmode":
            needs_ssl = needs_ssl or v not in ("disable", "allow", "prefer")
        elif k == "ssl":
            needs_ssl = needs_ssl or v.lower() not in ("false", "0", "disable")
        elif k == "channel_binding":
            continue
        else:
            kept.append((k, v))
    return urlunsplit((scheme, parts.netloc, parts.path, urlencode(kept), parts.fragment)), needs_ssl


def make_engine(url: str, pooled: bool = True) -> AsyncEngine:
    sa_url, needs_ssl = to_asyncpg_url(url)
    connect_args: dict = {"timeout": 10}
    if pooled:
        # PgBouncer in transaction mode cannot reuse prepared statements.
        connect_args["statement_cache_size"] = 0
    if needs_ssl:
        connect_args["ssl"] = True
    return create_async_engine(sa_url, pool_pre_ping=True, connect_args=connect_args)


_engine: AsyncEngine | None = None
_sessionmaker: async_sessionmaker[AsyncSession] | None = None


def get_engine() -> AsyncEngine:
    global _engine
    if _engine is None:
        url = get_settings().database_url
        if not url:
            raise RuntimeError("DATABASE_URL is not set")
        _engine = make_engine(url)
    return _engine


def get_sessionmaker() -> async_sessionmaker[AsyncSession]:
    global _sessionmaker
    if _sessionmaker is None:
        _sessionmaker = async_sessionmaker(get_engine(), expire_on_commit=False)
    return _sessionmaker


async def get_session() -> AsyncIterator[AsyncSession]:
    """FastAPI dependency. The engine connects lazily, so /health never touches it."""
    async with get_sessionmaker()() as session:
        yield session
