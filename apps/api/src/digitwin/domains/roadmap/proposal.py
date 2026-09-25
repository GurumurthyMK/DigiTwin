"""Roadmap proposal contracts.

A proposal is the single interchange format between proposers (template
today, AI tomorrow) and persistence. Tasks reference each other by
client-generated ``key`` strings; validation resolves them before any
database row exists, so an AI proposer never needs to know real ids.
"""

from typing import Literal

from pydantic import BaseModel, Field

TaskKind = Literal["learn", "practice", "build", "review", "assess"]

MAX_PHASES = 8
MAX_MILESTONES_PER_PHASE = 6
MAX_TASKS_PER_MILESTONE = 20
MIN_TASK_MINUTES = 5
MAX_TASK_MINUTES = 600
MAX_PHASE_HOURS = 200.0
MAX_ROADMAP_HOURS = 1200.0


class TaskProposal(BaseModel):
    key: str = Field(min_length=1, max_length=60)
    title: str = Field(min_length=1, max_length=300)
    description: str | None = Field(default=None, max_length=2000)
    kind: TaskKind = "learn"
    skill_name: str | None = Field(default=None, max_length=120)
    estimated_minutes: int = Field(ge=MIN_TASK_MINUTES, le=MAX_TASK_MINUTES)
    depends_on: list[str] = Field(default_factory=list, max_length=10)


class MilestoneProposal(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    rationale: str | None = Field(default=None, max_length=2000)
    tasks: list[TaskProposal] = Field(min_length=1, max_length=MAX_TASKS_PER_MILESTONE)


class PhaseProposal(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    rationale: str | None = Field(default=None, max_length=2000)
    focus_skills: list[str] = Field(default_factory=list, max_length=15)
    milestones: list[MilestoneProposal] = Field(
        min_length=1, max_length=MAX_MILESTONES_PER_PHASE
    )


class RoadmapProposal(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    generator: str = Field(default="template-v1", max_length=60)
    phases: list[PhaseProposal] = Field(min_length=1, max_length=MAX_PHASES)
