"""client document vault (storage quota on users) and document shares

Revision ID: 0005
Revises: 0004
Create Date: 2026-11-12 16:00:00
"""
from alembic import op
import sqlalchemy as sa


revision = '0005'
down_revision = '0004'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column('users', sa.Column('storage_used_bytes', sa.BigInteger(), server_default='0', nullable=False))
    op.add_column('users', sa.Column('storage_quota_bytes', sa.BigInteger(), server_default='52428800', nullable=False))
    op.create_table('document_shares',
    sa.Column('document_id', sa.UUID(), nullable=False),
    sa.Column('lead_id', sa.UUID(), nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.ForeignKeyConstraint(['document_id'], ['documents.id'], name=op.f('fk_document_shares_document_id_documents'), ondelete='CASCADE'),
    sa.ForeignKeyConstraint(['lead_id'], ['leads.id'], name=op.f('fk_document_shares_lead_id_leads'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('document_id', 'lead_id', name=op.f('pk_document_shares'))
    )
    op.create_index(op.f('ix_document_shares_lead_id'), 'document_shares', ['lead_id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_document_shares_lead_id'), table_name='document_shares')
    op.drop_table('document_shares')
    op.drop_column('users', 'storage_quota_bytes')
    op.drop_column('users', 'storage_used_bytes')
