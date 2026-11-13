"""indexes for the directory, calendar and leads queries

Revision ID: 0008
Revises: 0007
Create Date: 2026-11-13 12:00:00
"""
from alembic import op
import sqlalchemy as sa


revision = '0008'
down_revision = '0007'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_index(
        'ix_advocate_profiles_verified_created_at', 'advocate_profiles', [sa.text('created_at DESC'), 'id'],
        unique=False, postgresql_where=sa.text("verification_status = 'verified'"),
    )
    op.create_index('ix_advocate_profiles_specialisations_gin', 'advocate_profiles', ['specialisations'], unique=False, postgresql_using='gin')
    op.create_index('ix_advocate_profiles_languages_gin', 'advocate_profiles', ['languages'], unique=False, postgresql_using='gin')
    op.create_index('ix_bookings_advocate_id_slot_start', 'bookings', ['advocate_id', 'slot_start'], unique=False)
    op.create_index('ix_leads_advocate_id_status_created_at', 'leads', ['advocate_id', 'status', sa.text('created_at DESC')], unique=False)


def downgrade() -> None:
    op.drop_index('ix_leads_advocate_id_status_created_at', table_name='leads')
    op.drop_index('ix_bookings_advocate_id_slot_start', table_name='bookings')
    op.drop_index('ix_advocate_profiles_languages_gin', table_name='advocate_profiles')
    op.drop_index('ix_advocate_profiles_specialisations_gin', table_name='advocate_profiles')
    op.drop_index('ix_advocate_profiles_verified_created_at', table_name='advocate_profiles')
