"""Alembic runs against DATABASE_URL_DIRECT (non-pooled), never the PgBouncer URL."""
import asyncio

from alembic import context

from app.core.config import get_settings
from app.core.db import make_engine, to_asyncpg_url
from app.models import *  # noqa: F401,F403  (register models on Base.metadata)
from app.models.base import Base

config = context.config
target_metadata = Base.metadata


def _url() -> str:
    url = get_settings().database_url_direct
    if not url:
        raise RuntimeError("DATABASE_URL_DIRECT is not set")
    return url


def run_migrations_offline() -> None:
    context.configure(url=to_asyncpg_url(_url())[0], target_metadata=target_metadata, literal_binds=True)
    with context.begin_transaction():
        context.run_migrations()


def _do_run(connection) -> None:
    context.configure(connection=connection, target_metadata=target_metadata, compare_type=True)
    with context.begin_transaction():
        context.run_migrations()


async def run_migrations_online() -> None:
    engine = make_engine(_url(), pooled=False)
    async with engine.connect() as connection:
        await connection.run_sync(_do_run)
    await engine.dispose()


if context.is_offline_mode():
    run_migrations_offline()
else:
    asyncio.run(run_migrations_online())
