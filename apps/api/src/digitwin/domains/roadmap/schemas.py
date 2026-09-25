"""Roadmap response contracts (nested detail + summaries + adaptations)."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class TaskDetail(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    order: int
    title: str
    description: str | None
    kind: str
    skill_name: str | None
    estimated_minutes: int
    depends_on: list[int]
    depends_on_keys: list[str]
    status: str


class MilestoneDetail(BaseModel):
    id: int
    order: int
    title: str
    description: str | None
    rationale: str | None
    status: str
    estimated_hours: float
    progress: float
    tasks: list[TaskDetail]


class PhaseDetail(BaseModel):
    id: int
    order: int
    title: str
    description: str | None
    rationale: str | None
    focus_skills: list[str]
    status: str
    estimated_hours: float
    progress: float
    milestones: list[MilestoneDetail]


class RoadmapDetail(BaseModel):
    id: int
    title: str
    generator: str
    version: int
    is_current: bool
    status: str
    progress: float
    done_minutes: int
    total_minutes: int
    estimated_hours: float
    phases: list[PhaseDetail]
    created_at: datetime
    change_note: str | None = None


class RoadmapSummary(BaseModel):
    id: int
    title: str
    generator: str
    version: int
    is_current: bool
    status: str
    progress: float
    estimated_hours: float
    created_at: datetime
    change_note: str | None = None


class TaskStatusPatch(BaseModel):
    status: str = Field(pattern="^(pending|in_progress|done|skipped)$")


class AdaptationRecommendation(BaseModel):
    id: str
    type: str
    title: str
    reason: str
    detail: dict


class AdaptationApplyRequest(BaseModel):
    recommendation_ids: list[str] = Field(max_length=20)
