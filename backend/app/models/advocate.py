import uuid
from datetime import datetime, time

from sqlalchemy import BigInteger, CheckConstraint, DateTime, ForeignKey, Index, Integer, SmallInteger, String, Text, Time, func, text
from sqlalchemy.dialects.postgresql import ARRAY, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base
from app.models.enums import CATEGORIES, CONSULT_MODES, VERIFICATION_STATUSES, sql_array_of, sql_in

_EMPTY_ARRAY = text("'{}'::text[]")


class AdvocateProfile(Base):
    __tablename__ = "advocate_profiles"
    __table_args__ = (
        CheckConstraint(sql_in("verification_status", VERIFICATION_STATUSES), name="verification_status"),
        CheckConstraint(sql_array_of("specialisations", CATEGORIES), name="specialisations"),
        CheckConstraint(sql_array_of("consult_modes", CONSULT_MODES), name="consult_modes"),
        Index("ix_advocate_profiles_verification_status_city", "verification_status", "city"),
        # The directory lists verified advocates newest first.
        Index(
            "ix_advocate_profiles_verified_created_at",
            text("created_at DESC"),
            "id",
            postgresql_where=text("verification_status = 'verified'"),
        ),
        # Category and language filters use array containment (@>), which these indexes serve.
        Index("ix_advocate_profiles_specialisations_gin", "specialisations", postgresql_using="gin"),
        Index("ix_advocate_profiles_languages_gin", "languages", postgresql_using="gin"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True
    )
    slug: Mapped[str] = mapped_column(String(160), nullable=False, unique=True)
    enrollment_no: Mapped[str] = mapped_column(String(64), nullable=False)
    bar_council_state: Mapped[str] = mapped_column(String(8), nullable=False)  # code, e.g. "DL"
    enrollment_year: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    verification_status: Mapped[str] = mapped_column(String(16), nullable=False, server_default="pending")
    rejection_reason: Mapped[str | None] = mapped_column(Text)
    years_experience: Mapped[int | None] = mapped_column(SmallInteger)
    city: Mapped[str] = mapped_column(String(120), nullable=False)
    state: Mapped[str | None] = mapped_column(String(120))
    courts: Mapped[list[str]] = mapped_column(ARRAY(Text), nullable=False, server_default=_EMPTY_ARRAY)
    specialisations: Mapped[list[str]] = mapped_column(ARRAY(Text), nullable=False, server_default=_EMPTY_ARRAY)
    languages: Mapped[list[str]] = mapped_column(ARRAY(Text), nullable=False, server_default=_EMPTY_ARRAY)
    consult_fee_inr: Mapped[int | None] = mapped_column(Integer)
    fee_notes: Mapped[str | None] = mapped_column(Text)
    consult_modes: Mapped[list[str]] = mapped_column(ARRAY(Text), nullable=False, server_default=_EMPTY_ARRAY)
    bio: Mapped[str | None] = mapped_column(Text)
    education: Mapped[str | None] = mapped_column(Text)
    storage_used_bytes: Mapped[int] = mapped_column(BigInteger, nullable=False, server_default="0")
    storage_quota_bytes: Mapped[int] = mapped_column(BigInteger, nullable=False, server_default="209715200")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())


class AvailabilityRule(Base):
    __tablename__ = "availability_rules"
    __table_args__ = (
        CheckConstraint("weekday BETWEEN 0 AND 6", name="weekday"),
        CheckConstraint("end_time > start_time", name="time_order"),
        CheckConstraint("slot_minutes > 0", name="slot_minutes"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    advocate_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("advocate_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    weekday: Mapped[int] = mapped_column(SmallInteger, nullable=False)  # 0 = Sunday .. 6 = Saturday
    start_time: Mapped[time] = mapped_column(Time, nullable=False)  # local time, Asia/Kolkata
    end_time: Mapped[time] = mapped_column(Time, nullable=False)
    slot_minutes: Mapped[int] = mapped_column(SmallInteger, nullable=False, server_default="30")
