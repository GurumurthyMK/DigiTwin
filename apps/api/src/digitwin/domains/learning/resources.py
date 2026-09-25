"""Learning resources: curated catalog as data, ready for ingestion.

Resources attach to skills (primary axis) and optionally to one roadmap
task. The seed mirrors the original in-code catalog so behavior is
unchanged; a future ingestion pipeline writes rows in this shape without
touching the API contract.
"""

from datetime import datetime

from sqlalchemy import JSON, DateTime, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from digitwin.db.base import Base


class LearningResource(Base):
    __tablename__ = "learning_resources"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String(300))
    kind: Mapped[str] = mapped_column(String(40), default="reading")
    source: Mapped[str] = mapped_column(String(120), default="curated")
    url: Mapped[str | None] = mapped_column(String(500), default=None)
    minutes: Mapped[int] = mapped_column(Integer, default=20)
    skills: Mapped[list[str]] = mapped_column(JSON, default=list)
    difficulty: Mapped[str] = mapped_column(String(20), default="all")
    note: Mapped[str | None] = mapped_column(Text, default=None)
    task_id: Mapped[int | None] = mapped_column(
        ForeignKey("roadmap_tasks.id", ondelete="SET NULL"), default=None
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
