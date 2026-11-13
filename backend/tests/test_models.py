import os
import subprocess
import sys

from sqlalchemy.dialects import postgresql
from sqlalchemy.schema import CreateIndex, CreateTable

from app.models import Base
from app.models.enums import CATEGORIES

EXPECTED_TABLES = {
    "users", "advocate_profiles", "availability_rules", "bookings",
    "leads", "documents", "consultations", "consultation_turns", "calendar_events", "document_shares",
    "password_reset_tokens",
}


def test_all_tables_present():
    assert set(Base.metadata.tables) == EXPECTED_TABLES


def test_every_foreign_key_column_is_indexed():
    for table in Base.metadata.tables.values():
        indexed = {c.name for ix in table.indexes for c in ix.columns[:1]}
        indexed |= {c.name for c in table.primary_key.columns[:1]}
        indexed |= {c.name for u in table.constraints if u.__class__.__name__ == 'UniqueConstraint' for c in u.columns}  # unique => indexed
        for fk in table.foreign_keys:
            assert fk.parent.name in indexed, f"{table.name}.{fk.parent.name} has no index"


def test_advocate_profile_defaults_and_index():
    t = Base.metadata.tables["advocate_profiles"]
    assert t.c.storage_quota_bytes.server_default.arg == "209715200"
    assert t.c.verification_status.server_default.arg == "pending"
    assert any([c.name for c in ix.columns] == ["verification_status", "city"] for ix in t.indexes)


def test_booking_partial_unique_index():
    ix = next(i for i in Base.metadata.tables["bookings"].indexes if i.unique)
    sql = str(CreateIndex(ix).compile(dialect=postgresql.dialect()))
    assert "WHERE status NOT IN ('cancelled', 'declined')" in sql
    assert "advocate_id, slot_start" in sql


def test_specialisations_use_intake_categories():
    t = Base.metadata.tables["advocate_profiles"]
    sql = str(CreateTable(t).compile(dialect=postgresql.dialect()))
    for c in CATEGORIES:
        assert f"'{c}'" in sql


def test_consultation_turns_cascade_on_consultation_delete():
    fk = next(iter(Base.metadata.tables["consultation_turns"].foreign_keys))
    assert fk.ondelete == "CASCADE"


def test_migration_renders_offline_sql():
    env = {**os.environ, "DATABASE_URL_DIRECT": "postgresql+asyncpg://u:p@localhost/db"}
    out = subprocess.run([sys.executable, "-m", "alembic", "upgrade", "head", "--sql"],
                         capture_output=True, text=True, env=env)
    assert out.returncode == 0, out.stderr[-500:]
    assert out.stdout.count("CREATE TABLE") == len(EXPECTED_TABLES) + 1  # + alembic_version
    assert "ADD CONSTRAINT fk_bookings_lead_id_leads" in out.stdout
