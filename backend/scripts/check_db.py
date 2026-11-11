"""Check the database connections with SELECT 1: pooled (app) and direct (Alembic).

Run from /backend:  python -m scripts.check_db
"""
import asyncio
import sys

from sqlalchemy import text

from app.core.config import get_settings
from app.core.db import make_engine


async def check(label: str, url: str | None, pooled: bool) -> bool:
    if not url:
        print(f"{label}: NOT SET")
        return False
    engine = make_engine(url, pooled=pooled)
    try:
        async with engine.connect() as conn:
            value = (await conn.execute(text("SELECT 1"))).scalar_one()
        print(f"{label}: ok (SELECT 1 -> {value})")
        return True
    except Exception as exc:  # report the type only; messages can contain hostnames
        print(f"{label}: FAILED ({type(exc).__name__})")
        return False
    finally:
        await engine.dispose()


async def main() -> int:
    s = get_settings()
    results = [
        await check("DATABASE_URL (pooled)", s.database_url, True),
        await check("DATABASE_URL_DIRECT", s.database_url_direct, False),
    ]
    return 0 if all(results) else 1


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
