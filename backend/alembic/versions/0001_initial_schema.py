"""initial schema

Revision ID: 0001
Revises:
Create Date: 2026-11-11
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table('users',
    sa.Column('id', sa.UUID(), server_default=sa.text('gen_random_uuid()'), nullable=False),
    sa.Column('role', sa.String(length=16), nullable=False),
    sa.Column('full_name', sa.Text(), nullable=False),
    sa.Column('phone', sa.String(length=20), nullable=True),
    sa.Column('email', sa.String(length=320), nullable=True),
    sa.Column('password_hash', sa.Text(), nullable=True),
    sa.Column('preferred_language', sa.String(length=16), nullable=True),
    sa.Column('google_sub', sa.String(length=255), nullable=True),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.CheckConstraint("role IN ('client', 'advocate', 'admin')", name=op.f('ck_users_role')),
    sa.PrimaryKeyConstraint('id', name=op.f('pk_users')),
    sa.UniqueConstraint('email', name=op.f('uq_users_email')),
    sa.UniqueConstraint('google_sub', name=op.f('uq_users_google_sub')),
    sa.UniqueConstraint('phone', name=op.f('uq_users_phone'))
    )
    op.create_table('advocate_profiles',
    sa.Column('id', sa.UUID(), server_default=sa.text('gen_random_uuid()'), nullable=False),
    sa.Column('user_id', sa.UUID(), nullable=False),
    sa.Column('slug', sa.String(length=160), nullable=False),
    sa.Column('enrollment_no', sa.String(length=64), nullable=False),
    sa.Column('bar_council_state', sa.String(length=8), nullable=False),
    sa.Column('enrollment_year', sa.SmallInteger(), nullable=False),
    sa.Column('verification_status', sa.String(length=16), server_default='pending', nullable=False),
    sa.Column('rejection_reason', sa.Text(), nullable=True),
    sa.Column('years_experience', sa.SmallInteger(), nullable=True),
    sa.Column('city', sa.String(length=120), nullable=False),
    sa.Column('state', sa.String(length=120), nullable=True),
    sa.Column('courts', postgresql.ARRAY(sa.Text()), server_default=sa.text("'{}'::text[]"), nullable=False),
    sa.Column('specialisations', postgresql.ARRAY(sa.Text()), server_default=sa.text("'{}'::text[]"), nullable=False),
    sa.Column('languages', postgresql.ARRAY(sa.Text()), server_default=sa.text("'{}'::text[]"), nullable=False),
    sa.Column('consult_fee_inr', sa.Integer(), nullable=True),
    sa.Column('fee_notes', sa.Text(), nullable=True),
    sa.Column('consult_modes', postgresql.ARRAY(sa.Text()), server_default=sa.text("'{}'::text[]"), nullable=False),
    sa.Column('bio', sa.Text(), nullable=True),
    sa.Column('education', sa.Text(), nullable=True),
    sa.Column('storage_used_bytes', sa.BigInteger(), server_default='0', nullable=False),
    sa.Column('storage_quota_bytes', sa.BigInteger(), server_default='209715200', nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.CheckConstraint("consult_modes <@ ARRAY['video', 'phone', 'in_person']::text[]", name=op.f('ck_advocate_profiles_consult_modes')),
    sa.CheckConstraint("specialisations <@ ARRAY['property', 'family', 'criminal', 'consumer', 'labour', 'cyber', 'business', 'tenancy', 'documents', 'other']::text[]", name=op.f('ck_advocate_profiles_specialisations')),
    sa.CheckConstraint("verification_status IN ('pending', 'verified', 'rejected')", name=op.f('ck_advocate_profiles_verification_status')),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], name=op.f('fk_advocate_profiles_user_id_users'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id', name=op.f('pk_advocate_profiles')),
    sa.UniqueConstraint('slug', name=op.f('uq_advocate_profiles_slug')),
    sa.UniqueConstraint('user_id', name=op.f('uq_advocate_profiles_user_id'))
    )
    op.create_index('ix_advocate_profiles_verification_status_city', 'advocate_profiles', ['verification_status', 'city'], unique=False)
    op.create_table('availability_rules',
    sa.Column('id', sa.UUID(), server_default=sa.text('gen_random_uuid()'), nullable=False),
    sa.Column('advocate_id', sa.UUID(), nullable=False),
    sa.Column('weekday', sa.SmallInteger(), nullable=False),
    sa.Column('start_time', sa.Time(), nullable=False),
    sa.Column('end_time', sa.Time(), nullable=False),
    sa.Column('slot_minutes', sa.SmallInteger(), server_default='30', nullable=False),
    sa.CheckConstraint('end_time > start_time', name=op.f('ck_availability_rules_time_order')),
    sa.CheckConstraint('slot_minutes > 0', name=op.f('ck_availability_rules_slot_minutes')),
    sa.CheckConstraint('weekday BETWEEN 0 AND 6', name=op.f('ck_availability_rules_weekday')),
    sa.ForeignKeyConstraint(['advocate_id'], ['advocate_profiles.id'], name=op.f('fk_availability_rules_advocate_id_advocate_profiles'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id', name=op.f('pk_availability_rules'))
    )
    op.create_index(op.f('ix_availability_rules_advocate_id'), 'availability_rules', ['advocate_id'], unique=False)
    op.create_table('bookings',
    sa.Column('id', sa.UUID(), server_default=sa.text('gen_random_uuid()'), nullable=False),
    sa.Column('advocate_id', sa.UUID(), nullable=False),
    sa.Column('client_user_id', sa.UUID(), nullable=True),
    sa.Column('slot_start', sa.DateTime(timezone=True), nullable=False),
    sa.Column('slot_end', sa.DateTime(timezone=True), nullable=False),
    sa.Column('mode', sa.String(length=16), nullable=False),
    sa.Column('status', sa.String(length=16), server_default='requested', nullable=False),
    sa.Column('citizen_name', sa.Text(), nullable=False),
    sa.Column('citizen_phone', sa.String(length=20), nullable=False),
    sa.Column('consent_shared', sa.Boolean(), server_default='false', nullable=False),
    sa.Column('lead_id', sa.UUID(), nullable=True),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.CheckConstraint("mode IN ('video', 'phone', 'in_person')", name=op.f('ck_bookings_mode')),
    sa.CheckConstraint("status IN ('requested', 'confirmed', 'declined', 'cancelled', 'completed')", name=op.f('ck_bookings_status')),
    sa.CheckConstraint('slot_end > slot_start', name=op.f('ck_bookings_slot_order')),
    sa.ForeignKeyConstraint(['advocate_id'], ['advocate_profiles.id'], name=op.f('fk_bookings_advocate_id_advocate_profiles'), ondelete='CASCADE'),
    sa.ForeignKeyConstraint(['client_user_id'], ['users.id'], name=op.f('fk_bookings_client_user_id_users'), ondelete='SET NULL'),
    sa.PrimaryKeyConstraint('id', name=op.f('pk_bookings'))
    )
    op.create_index(op.f('ix_bookings_advocate_id'), 'bookings', ['advocate_id'], unique=False)
    op.create_index(op.f('ix_bookings_client_user_id'), 'bookings', ['client_user_id'], unique=False)
    op.create_index(op.f('ix_bookings_lead_id'), 'bookings', ['lead_id'], unique=False)
    op.create_index('uq_bookings_advocate_slot_active', 'bookings', ['advocate_id', 'slot_start'], unique=True, postgresql_where=sa.text("status NOT IN ('cancelled', 'declined')"))
    op.create_table('leads',
    sa.Column('id', sa.UUID(), server_default=sa.text('gen_random_uuid()'), nullable=False),
    sa.Column('advocate_id', sa.UUID(), nullable=False),
    sa.Column('booking_id', sa.UUID(), nullable=True),
    sa.Column('intake', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
    sa.Column('category', sa.String(length=16), nullable=False),
    sa.Column('urgency', sa.String(length=16), nullable=False),
    sa.Column('language', sa.String(length=16), nullable=False),
    sa.Column('status', sa.String(length=16), server_default='new', nullable=False),
    sa.Column('decline_reason', sa.Text(), nullable=True),
    sa.Column('document_checklist', postgresql.JSONB(astext_type=sa.Text()), server_default=sa.text("'[]'::jsonb"), nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.CheckConstraint("category IN ('property', 'family', 'criminal', 'consumer', 'labour', 'cyber', 'business', 'tenancy', 'documents', 'other')", name=op.f('ck_leads_category')),
    sa.CheckConstraint("status IN ('new', 'accepted', 'declined')", name=op.f('ck_leads_status')),
    sa.CheckConstraint("urgency IN ('low', 'medium', 'high', 'emergency')", name=op.f('ck_leads_urgency')),
    sa.ForeignKeyConstraint(['advocate_id'], ['advocate_profiles.id'], name=op.f('fk_leads_advocate_id_advocate_profiles'), ondelete='CASCADE'),
    sa.ForeignKeyConstraint(['booking_id'], ['bookings.id'], name=op.f('fk_leads_booking_id_bookings'), ondelete='SET NULL'),
    sa.PrimaryKeyConstraint('id', name=op.f('pk_leads'))
    )
    op.create_index(op.f('ix_leads_advocate_id'), 'leads', ['advocate_id'], unique=False)
    op.create_index(op.f('ix_leads_booking_id'), 'leads', ['booking_id'], unique=False)
    # bookings <-> leads is circular: this FK can only be added once leads exists.
    op.create_foreign_key('fk_bookings_lead_id_leads', 'bookings', 'leads', ['lead_id'], ['id'], ondelete='SET NULL')
    op.create_table('consultations',
    sa.Column('id', sa.UUID(), server_default=sa.text('gen_random_uuid()'), nullable=False),
    sa.Column('user_id', sa.UUID(), nullable=True),
    sa.Column('anonymous_session_id', sa.String(length=64), nullable=True),
    sa.Column('language', sa.String(length=16), nullable=False),
    sa.Column('consent_store_audio', sa.Boolean(), server_default='false', nullable=False),
    sa.Column('delete_after', sa.DateTime(timezone=True), nullable=True),
    sa.Column('lead_id', sa.UUID(), nullable=True),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.ForeignKeyConstraint(['lead_id'], ['leads.id'], name=op.f('fk_consultations_lead_id_leads'), ondelete='SET NULL'),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], name=op.f('fk_consultations_user_id_users'), ondelete='SET NULL'),
    sa.PrimaryKeyConstraint('id', name=op.f('pk_consultations'))
    )
    op.create_index(op.f('ix_consultations_anonymous_session_id'), 'consultations', ['anonymous_session_id'], unique=False)
    op.create_index(op.f('ix_consultations_lead_id'), 'consultations', ['lead_id'], unique=False)
    op.create_index(op.f('ix_consultations_user_id'), 'consultations', ['user_id'], unique=False)
    op.create_table('documents',
    sa.Column('id', sa.UUID(), server_default=sa.text('gen_random_uuid()'), nullable=False),
    sa.Column('lead_id', sa.UUID(), nullable=True),
    sa.Column('owner_user_id', sa.UUID(), nullable=False),
    sa.Column('file_name', sa.Text(), nullable=False),
    sa.Column('mime_type', sa.String(length=120), nullable=False),
    sa.Column('size_bytes', sa.BigInteger(), nullable=False),
    sa.Column('object_key', sa.Text(), nullable=False),
    sa.Column('encrypted_data_key', sa.Text(), nullable=False),
    sa.Column('uploaded_by', sa.UUID(), nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.ForeignKeyConstraint(['lead_id'], ['leads.id'], name=op.f('fk_documents_lead_id_leads'), ondelete='SET NULL'),
    sa.ForeignKeyConstraint(['owner_user_id'], ['users.id'], name=op.f('fk_documents_owner_user_id_users'), ondelete='CASCADE'),
    sa.ForeignKeyConstraint(['uploaded_by'], ['users.id'], name=op.f('fk_documents_uploaded_by_users'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id', name=op.f('pk_documents')),
    sa.UniqueConstraint('object_key', name=op.f('uq_documents_object_key'))
    )
    op.create_index(op.f('ix_documents_lead_id'), 'documents', ['lead_id'], unique=False)
    op.create_index(op.f('ix_documents_owner_user_id'), 'documents', ['owner_user_id'], unique=False)
    op.create_index(op.f('ix_documents_uploaded_by'), 'documents', ['uploaded_by'], unique=False)
    op.create_table('consultation_turns',
    sa.Column('id', sa.UUID(), server_default=sa.text('gen_random_uuid()'), nullable=False),
    sa.Column('consultation_id', sa.UUID(), nullable=False),
    sa.Column('role', sa.String(length=16), nullable=False),
    sa.Column('text', sa.Text(), nullable=False),
    sa.Column('audio_object_key', sa.Text(), nullable=True),
    sa.Column('duration_s', sa.Integer(), nullable=True),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.CheckConstraint("role IN ('user', 'assistant')", name=op.f('ck_consultation_turns_role')),
    sa.ForeignKeyConstraint(['consultation_id'], ['consultations.id'], name=op.f('fk_consultation_turns_consultation_id_consultations'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id', name=op.f('pk_consultation_turns'))
    )
    op.create_index(op.f('ix_consultation_turns_consultation_id'), 'consultation_turns', ['consultation_id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_consultation_turns_consultation_id'), table_name='consultation_turns')
    op.drop_table('consultation_turns')
    op.drop_index(op.f('ix_documents_uploaded_by'), table_name='documents')
    op.drop_index(op.f('ix_documents_owner_user_id'), table_name='documents')
    op.drop_index(op.f('ix_documents_lead_id'), table_name='documents')
    op.drop_table('documents')
    op.drop_index(op.f('ix_consultations_user_id'), table_name='consultations')
    op.drop_index(op.f('ix_consultations_lead_id'), table_name='consultations')
    op.drop_index(op.f('ix_consultations_anonymous_session_id'), table_name='consultations')
    op.drop_table('consultations')
    op.drop_constraint('fk_bookings_lead_id_leads', 'bookings', type_='foreignkey')
    op.drop_index(op.f('ix_leads_booking_id'), table_name='leads')
    op.drop_index(op.f('ix_leads_advocate_id'), table_name='leads')
    op.drop_table('leads')
    op.drop_index('uq_bookings_advocate_slot_active', table_name='bookings', postgresql_where=sa.text("status NOT IN ('cancelled', 'declined')"))
    op.drop_index(op.f('ix_bookings_lead_id'), table_name='bookings')
    op.drop_index(op.f('ix_bookings_client_user_id'), table_name='bookings')
    op.drop_index(op.f('ix_bookings_advocate_id'), table_name='bookings')
    op.drop_table('bookings')
    op.drop_index(op.f('ix_availability_rules_advocate_id'), table_name='availability_rules')
    op.drop_table('availability_rules')
    op.drop_index('ix_advocate_profiles_verification_status_city', table_name='advocate_profiles')
    op.drop_table('advocate_profiles')
    op.drop_table('users')
