"""calendar events

Revision ID: 0002
Revises: 0001
Create Date: 2026-11-11 18:59:52.611832
"""
from alembic import op
import sqlalchemy as sa


revision = '0002'
down_revision = '0001'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table('calendar_events',
    sa.Column('id', sa.UUID(), server_default=sa.text('gen_random_uuid()'), nullable=False),
    sa.Column('user_id', sa.UUID(), nullable=False),
    sa.Column('type', sa.String(length=16), nullable=False),
    sa.Column('title', sa.Text(), nullable=False),
    sa.Column('start_at', sa.DateTime(timezone=True), nullable=False),
    sa.Column('duration_min', sa.Integer(), server_default='0', nullable=False),
    sa.Column('all_day', sa.Boolean(), server_default='false', nullable=False),
    sa.Column('with_name', sa.Text(), nullable=True),
    sa.Column('mode', sa.String(length=32), nullable=True),
    sa.Column('location', sa.Text(), nullable=True),
    sa.Column('notes', sa.Text(), nullable=True),
    sa.Column('status', sa.String(length=16), server_default='scheduled', nullable=False),
    sa.Column('sample', sa.Boolean(), server_default='false', nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.CheckConstraint("status IN ('scheduled', 'completed', 'cancelled')", name=op.f('ck_calendar_events_status')),
    sa.CheckConstraint("type IN ('consultation', 'hearing', 'deadline', 'reminder')", name=op.f('ck_calendar_events_type')),
    sa.CheckConstraint('duration_min >= 0', name=op.f('ck_calendar_events_duration')),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], name=op.f('fk_calendar_events_user_id_users'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id', name=op.f('pk_calendar_events'))
    )
    op.create_index('ix_calendar_events_user_id_start_at', 'calendar_events', ['user_id', 'start_at'], unique=False)


def downgrade() -> None:
    op.drop_index('ix_calendar_events_user_id_start_at', table_name='calendar_events')
    op.drop_table('calendar_events')
