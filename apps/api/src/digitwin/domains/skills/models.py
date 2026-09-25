"""Skills domain: self-assessed current state with provenance."""

from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column

from digitwin.db.base import Base


class Skill(Base):
    __tablename__ = "skills"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    name: Mapped[str] = mapped_column(String(120))
    confidence: Mapped[int] = mapped_column(
        Integer
    )  # 0-100, current self-assessed proficiency
    category: Mapped[str | None] = mapped_column(String(80), default=None)
    required_level: Mapped[int | None] = mapped_column(
        Integer, default=None
    )  # 0-100 target, assigned by roadmap generation
    source: Mapped[str] = mapped_column(String(60), default="self_assessment")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
