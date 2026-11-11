import uuid
from datetime import datetime

from sqlalchemy import Boolean, CheckConstraint, DateTime, ForeignKey, Index, Integer, String, Text, func, text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base
from app.models.enums import EVENT_STATUSES, EVENT_TYPES, sql_in


class CalendarEvent(Base):
    """A personal calendar entry (src/lib/api/types.ts CalendarEvent), owned by one user."""

    __tablename__ = "calendar_events"
    __table_args__ = (
        CheckConstraint(sql_in("type", EVENT_TYPES), name="type"),
        CheckConstraint(sql_in("status", EVENT_STATUSES), name="status"),
        CheckConstraint("duration_min >= 0", name="duration"),
        Index("ix_calendar_events_user_id_start_at", "user_id", "start_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    type: Mapped[str] = mapped_column(String(16), nullable=False)
    title: Mapped[str] = mapped_column(Text, nullable=False)
    start_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    duration_min: Mapped[int] = mapped_column(Integer, nullable=False, server_default="0")
    all_day: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default="false")
    with_name: Mapped[str | None] = mapped_column(Text)
    mode: Mapped[str | None] = mapped_column(String(32))
    location: Mapped[str | None] = mapped_column(Text)
    notes: Mapped[str | None] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(16), nullable=False, server_default="scheduled")
    sample: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default="false")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
