"""Rotate FILE_ENCRYPTION_KEY: re-wrap every document's data key under a new master secret.

Only the small wrapped keys in the database change; the encrypted objects in the bucket are untouched.
Run from /backend with the OLD and NEW secrets in the environment (never on the command line):

    OLD_FILE_ENCRYPTION_KEY=... NEW_FILE_ENCRYPTION_KEY=... python -m scripts.rotate_file_key          # dry run
    OLD_FILE_ENCRYPTION_KEY=... NEW_FILE_ENCRYPTION_KEY=... python -m scripts.rotate_file_key --apply  # write

The dry run unwraps every key with the old secret and changes nothing. --apply does it all in one transaction,
so a failure leaves the database as it was. Prints counts only. See README "Rotating FILE_ENCRYPTION_KEY".
"""
import asyncio
import os
import sys

from sqlalchemy import select

from app.core.config import get_settings
from app.core.crypto import CryptoError, rewrap_key
from app.core.db import make_engine
from app.models import Document


async def main(apply: bool) -> int:
    old, new = os.environ.get("OLD_FILE_ENCRYPTION_KEY"), os.environ.get("NEW_FILE_ENCRYPTION_KEY")
    if not old or not new or old == new:
        print("Set OLD_FILE_ENCRYPTION_KEY and NEW_FILE_ENCRYPTION_KEY to two different values.")
        return 2
    url = get_settings().database_url_direct
    if not url:
        print("DATABASE_URL_DIRECT is not set.")
        return 2
    engine = make_engine(url, pooled=False)
    total = failed = 0
    updates: list[tuple] = []
    try:
        async with engine.begin() as conn:
            rows = (await conn.execute(
                select(Document.id, Document.encrypted_data_key).where(Document.encrypted_data_key.is_not(None))
            )).all()
            for doc_id, wrapped in rows:
                total += 1
                try:
                    updates.append((doc_id, rewrap_key(wrapped, str(doc_id), old, new)))
                except CryptoError:
                    failed += 1
            if failed:
                print(f"{failed} of {total} keys did not unwrap with the OLD secret. Nothing was changed.")
                return 1
            if apply:
                for doc_id, updated in updates:
                    await conn.execute(
                        Document.__table__.update().where(Document.id == doc_id).values(encrypted_data_key=updated)
                    )
        print(f"{'Re-wrapped' if apply else 'Checked (dry run)'} {total} document keys.")
        return 0
    finally:
        await engine.dispose()


if __name__ == "__main__":
    sys.exit(asyncio.run(main("--apply" in sys.argv)))
