"""Async SQLAlchemy engine for Neon's pooled (PgBouncer, transaction mode) URL."""
from collections.abc import AsyncIterator
from dataclasses import dataclass
from urllib.parse import parse_qsl, unquote, urlencode, urlsplit, urlunsplit

from sqlalchemy import URL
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


@dataclass(frozen=True)
class DbTarget:
    host: str
    port: int
    user: str
    password: str
    database: str
    ssl: bool


def parse_database_url(url: str) -> DbTarget:
    """Read a postgres URL ourselves. Every connection field is passed to the driver explicitly, so no PG*
    environment variable (PGPORT, PGHOST, PGSSLMODE, ...) can change where or how we connect."""
    parts = urlsplit(url)
    if parts.scheme not in ("postgres", "postgresql", "postgresql+asyncpg"):
        raise RuntimeError("The database URL must start with postgresql://")
    if not parts.hostname or not parts.path.strip("/"):
        raise RuntimeError("The database URL needs a host and a database name")
    ssl = False
    for k, v in parse_qsl(parts.query, keep_blank_values=True):
        if k == "sslmode":
            ssl = ssl or v not in ("disable", "allow", "prefer")
        elif k == "ssl":
            ssl = ssl or v.lower() not in ("false", "0", "disable")
    return DbTarget(
        host=parts.hostname, port=parts.port or 5432, user=unquote(parts.username or ""),
        password=unquote(parts.password or ""), database=unquote(parts.path.lstrip("/")), ssl=ssl,
    )


def make_engine(url: str, pooled: bool = True) -> AsyncEngine:
    t = parse_database_url(url)
    sa_url = URL.create(
        "postgresql+asyncpg", username=t.user or None, password=t.password or None, host=t.host, port=t.port,
        database=t.database,
    )
    connect_args: dict = {"timeout": 10, "ssl": t.ssl, "host": t.host, "port": t.port, "user": t.user,
                          "password": t.password, "database": t.database}
    if pooled:
        # PgBouncer in transaction mode cannot reuse prepared statements.
        connect_args["statement_cache_size"] = 0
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
