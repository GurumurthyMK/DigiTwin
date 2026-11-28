"""Roadmap domain: persisted trajectory from current state to goal.

A roadmap is versioned per user: exactly one row is ``is_current``.
Phases → milestones → tasks form the execution tree; tasks may declare
dependencies on earlier tasks by id (validated acyclic before persist).
"""

from datetime import datetime

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from digitwin.db.base import Base


class Roadmap(Base):
    __tablename__ = "roadmaps"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    goal_id: Mapped[int | None] = mapped_column(
        ForeignKey("goals.id", ondelete="SET NULL"), default=None
    )
    title: Mapped[str] = mapped_column(String(200))
    generator: Mapped[str] = mapped_column(String(60), default="template-v1")
    version: Mapped[int] = mapped_column(Integer, default=1)
    is_current: Mapped[bool] = mapped_column(Boolean, default=True)
    status: Mapped[str] = mapped_column(String(20), default="active")
    # Human-readable answer to "why did my roadmap change?".
    change_note: Mapped[str | None] = mapped_column(Text, default=None)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    # Eager tree: reading a roadmap must not fan out into per-level queries.
    phases: Mapped[list["RoadmapPhase"]] = relationship(
        back_populates="roadmap",
        cascade="all, delete-orphan",
        order_by="RoadmapPhase.order",
        lazy="selectin",
    )


class RoadmapPhase(Base):
    __tablename__ = "roadmap_phases"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    roadmap_id: Mapped[int] = mapped_column(
        ForeignKey("roadmaps.id", ondelete="CASCADE"), index=True
    )
    order: Mapped[int] = mapped_column(Integer)
    title: Mapped[str] = mapped_column(String(200))
    description: Mapped[str | None] = mapped_column(Text, default=None)
    # Why this phase exists for THIS student — gap/dependency reasoning.
    rationale: Mapped[str | None] = mapped_column(Text, default=None)
    focus_skills: Mapped[list[str]] = mapped_column(JSON, default=list)
    status: Mapped[str] = mapped_column(String(20), default="pending")
    estimated_hours: Mapped[float] = mapped_column(default=0)
    roadmap: Mapped["Roadmap"] = relationship(back_populates="phases")
    milestones: Mapped[list["RoadmapMilestone"]] = relationship(
        back_populates="phase",
        cascade="all, delete-orphan",
        order_by="RoadmapMilestone.order",
        lazy="selectin",
    )


class RoadmapMilestone(Base):
    __tablename__ = "roadmap_milestones"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    phase_id: Mapped[int] = mapped_column(
        ForeignKey("roadmap_phases.id", ondelete="CASCADE"), index=True
    )
    order: Mapped[int] = mapped_column(Integer)
    title: Mapped[str] = mapped_column(String(200))
    description: Mapped[str | None] = mapped_column(Text, default=None)
    # Why this milestone exists for this student (frozen at generation).
    rationale: Mapped[str | None] = mapped_column(Text, default=None)
    status: Mapped[str] = mapped_column(String(20), default="pending")
    estimated_hours: Mapped[float] = mapped_column(default=0)
    phase: Mapped["RoadmapPhase"] = relationship(back_populates="milestones")
    tasks: Mapped[list["RoadmapTask"]] = relationship(
        back_populates="milestone",
        cascade="all, delete-orphan",
        order_by="RoadmapTask.order",
        lazy="selectin",
    )


class RoadmapTask(Base):
    __tablename__ = "roadmap_tasks"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    milestone_id: Mapped[int] = mapped_column(
        ForeignKey("roadmap_milestones.id", ondelete="CASCADE"), index=True
    )
    order: Mapped[int] = mapped_column(Integer)
    title: Mapped[str] = mapped_column(String(300))
    description: Mapped[str | None] = mapped_column(Text, default=None)
    kind: Mapped[str] = mapped_column(String(40), default="learn")
    skill_name: Mapped[str | None] = mapped_column(String(120), default=None)
    estimated_minutes: Mapped[int] = mapped_column(Integer, default=30)
    # Ids of RoadmapTasks (same roadmap) that must complete first.
    depends_on: Mapped[list[int]] = mapped_column(JSON, default=list)
    status: Mapped[str] = mapped_column(String(20), default="pending")
    milestone: Mapped["RoadmapMilestone"] = relationship(back_populates="tasks")
