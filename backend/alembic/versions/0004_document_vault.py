"""documents: upload status, category, note, updated_at; the wrapped data key is empty while pending

Revision ID: 0004
Revises: 0003
Create Date: 2026-11-12 14:00:00
"""
from alembic import op
import sqlalchemy as sa


revision = '0004'
down_revision = '0003'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column('documents', sa.Column('status', sa.String(length=16), server_default='pending', nullable=False))
    op.add_column('documents', sa.Column('category', sa.String(length=40), server_default='other', nullable=False))
    op.add_column('documents', sa.Column('note', sa.Text(), nullable=True))
    op.add_column('documents', sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False))
    op.alter_column('documents', 'encrypted_data_key', existing_type=sa.Text(), nullable=True)
    op.create_check_constraint(op.f('ck_documents_status'), 'documents', "status IN ('pending', 'complete')")
    op.create_index('ix_documents_status_created_at', 'documents', ['status', 'created_at'])


def downgrade() -> None:
    op.drop_index('ix_documents_status_created_at', table_name='documents')
    op.drop_constraint(op.f('ck_documents_status'), 'documents', type_='check')
    op.execute("DELETE FROM documents WHERE encrypted_data_key IS NULL")
    op.alter_column('documents', 'encrypted_data_key', existing_type=sa.Text(), nullable=False)
    op.drop_column('documents', 'updated_at')
    op.drop_column('documents', 'note')
    op.drop_column('documents', 'category')
    op.drop_column('documents', 'status')
