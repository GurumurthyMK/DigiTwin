"""Profile domain: interests, experience, availability, learning preferences."""

from datetime import datetime

from sqlalchemy import JSON, DateTime, Float, ForeignKey, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from digitwin.db.base import Base


class Profile(Base):
    __tablename__ = "profiles"

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    interests: Mapped[list[str]] = mapped_column(JSON, default=list)
    experience_text: Mapped[str | None] = mapped_column(Text, default=None)
    projects: Mapped[list[str]] = mapped_column(JSON, default=list)
    weekday_hours: Mapped[float] = mapped_column(Float, default=0)
    weekend_hours: Mapped[float] = mapped_column(Float, default=0)
    preferred_windows: Mapped[list[str]] = mapped_column(JSON, default=list)
    learning_formats: Mapped[list[str]] = mapped_column(JSON, default=list)
    study_style: Mapped[str | None] = mapped_column(String(120), default=None)
    onboarding_completed: Mapped[bool] = mapped_column(default=False)
    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), default=None
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
