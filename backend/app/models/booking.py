import uuid
from datetime import datetime

from sqlalchemy import Boolean, CheckConstraint, DateTime, ForeignKey, Index, String, Text, func, text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base
from app.models.enums import BOOKING_STATUSES, CONSULT_MODES, sql_in


class Booking(Base):
    __tablename__ = "bookings"
    __table_args__ = (
        CheckConstraint(sql_in("status", BOOKING_STATUSES), name="status"),
        CheckConstraint(sql_in("mode", CONSULT_MODES), name="mode"),
        CheckConstraint("slot_end > slot_start", name="slot_order"),
        # Calendar and slot lookups: an advocate's bookings in a time range.
        Index("ix_bookings_advocate_id_slot_start", "advocate_id", "slot_start"),
        # One live booking per advocate per slot; cancelled/declined slots free up.
        Index(
            "uq_bookings_advocate_slot_active",
            "advocate_id",
            "slot_start",
            unique=True,
            postgresql_where=text("status NOT IN ('cancelled', 'declined')"),
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    advocate_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("advocate_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    client_user_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), index=True
    )
    slot_start: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    slot_end: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    mode: Mapped[str] = mapped_column(String(16), nullable=False)
    status: Mapped[str] = mapped_column(String(16), nullable=False, server_default="requested")
    citizen_name: Mapped[str] = mapped_column(Text, nullable=False)
    citizen_phone: Mapped[str] = mapped_column(String(20), nullable=False)
    consent_shared: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default="false")
    # bookings <-> leads is circular; the FK is added after both tables exist.
    lead_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("leads.id", ondelete="SET NULL", use_alter=True, name="fk_bookings_lead_id_leads"),
        index=True,
    )
    # Bookings made without an account get a random confirmation token (shown once, in the confirmation link).
    # Only its SHA-256 and expiry are stored; the cleanup job clears both once it has expired.
    confirmation_token_hash: Mapped[str | None] = mapped_column(String(64), index=True)
    confirmation_expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
