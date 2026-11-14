"""Saved consultation intake and sticky model. Unsaved sessions create no rows."""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "0009"
down_revision = "0008"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("consultations", sa.Column("intake", postgresql.JSONB(), nullable=True))
    op.add_column("consultations", sa.Column("llm_model", sa.String(160), nullable=True))


def downgrade():
    op.drop_column("consultations", "llm_model")
    op.drop_column("consultations", "intake")
