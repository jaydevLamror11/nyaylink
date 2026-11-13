"""leads: the AI summary is optional; default advocate state from the Bar Council

Revision ID: 0003
Revises: 0002
Create Date: 2026-11-12 10:00:00
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision = '0003'
down_revision = '0002'
branch_labels = None
depends_on = None

# Same table as app.core.constants.BAR_COUNCIL_STATES (copied: migrations must not depend on app code).
STATES = {
    "AP": "Andhra Pradesh", "AS": "Assam", "BR": "Bihar", "CG": "Chhattisgarh", "DL": "Delhi", "GJ": "Gujarat",
    "HP": "Himachal Pradesh", "JK": "Jammu & Kashmir", "JH": "Jharkhand", "KA": "Karnataka", "KL": "Kerala",
    "MP": "Madhya Pradesh", "MH": "Maharashtra", "OR": "Odisha", "PH": "Punjab", "RJ": "Rajasthan",
    "TN": "Tamil Nadu", "TS": "Telangana", "UP": "Uttar Pradesh", "UK": "Uttarakhand", "WB": "West Bengal",
}


def upgrade() -> None:
    op.alter_column('leads', 'intake', existing_type=postgresql.JSONB(astext_type=sa.Text()), nullable=True)
    op.alter_column('leads', 'category', existing_type=sa.String(length=16), nullable=True)
    op.alter_column('leads', 'urgency', existing_type=sa.String(length=16), nullable=True)
    op.alter_column('leads', 'language', existing_type=sa.String(length=16), nullable=True)
    # Advocates created before state was defaulted get their Bar Council's principal state.
    for code, state in STATES.items():
        op.execute(
            sa.text("UPDATE advocate_profiles SET state = :state WHERE state IS NULL AND bar_council_state = :code")
            .bindparams(state=state, code=code)
        )


def downgrade() -> None:
    # Leads without a shared summary cannot satisfy the old NOT NULL columns, so they are removed.
    op.execute("DELETE FROM leads WHERE intake IS NULL")
    op.alter_column('leads', 'language', existing_type=sa.String(length=16), nullable=False)
    op.alter_column('leads', 'urgency', existing_type=sa.String(length=16), nullable=False)
    op.alter_column('leads', 'category', existing_type=sa.String(length=16), nullable=False)
    op.alter_column('leads', 'intake', existing_type=postgresql.JSONB(astext_type=sa.Text()), nullable=False)
