"""Goals domain: the student's desired future. One active goal in Phase 2."""

from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column

from digitwin.db.base import Base


class Goal(Base):
    __tablename__ = "goals"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    target_role: Mapped[str] = mapped_column(String(200))
    domain: Mapped[str | None] = mapped_column(String(200), default=None)
    outcome: Mapped[str | None] = mapped_column(String(500), default=None)
    timeline_months: Mapped[int] = mapped_column(Integer)
    priority: Mapped[str] = mapped_column(
        String(20), default="high"
    )  # low | medium | high
    status: Mapped[str] = mapped_column(
        String(20), default="active"
    )  # active | paused | completed
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
