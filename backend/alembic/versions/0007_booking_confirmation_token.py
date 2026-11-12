"""booking confirmation token (hash and expiry) for bookings made without an account

Revision ID: 0007
Revises: 0006
Create Date: 2026-11-13 09:00:00
"""
from alembic import op
import sqlalchemy as sa


revision = '0007'
down_revision = '0006'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column('bookings', sa.Column('confirmation_token_hash', sa.String(length=64), nullable=True))
    op.add_column('bookings', sa.Column('confirmation_expires_at', sa.DateTime(timezone=True), nullable=True))
    op.create_index(op.f('ix_bookings_confirmation_token_hash'), 'bookings', ['confirmation_token_hash'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_bookings_confirmation_token_hash'), table_name='bookings')
    op.drop_column('bookings', 'confirmation_expires_at')
    op.drop_column('bookings', 'confirmation_token_hash')
