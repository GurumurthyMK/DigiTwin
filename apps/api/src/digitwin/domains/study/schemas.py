"""Study contracts."""

from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field


class GeneratePlanRequest(BaseModel):
    week_start: date | None = Field(
        default=None,
        description="Monday of the target week; defaults to this week's Monday",
    )


class SessionItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    roadmap_task_id: int
    task_title: str
    skill_name: str | None
    kind: str
    scheduled_date: date
    minutes_planned: int
    minutes_actual: int | None
    order: int
    status: str
    derived_state: str
    reason: str | None
    overflow: bool
    rescheduled_from_id: int | None
    resources: list[dict] = []


class PlannedDayDetail(BaseModel):
    day: date
    kind: str
    budget_minutes: int
    used_minutes: int
    sessions: list[SessionItem]
    explanation: str


class PlanDetail(BaseModel):
    id: int
    roadmap_id: int
    week_start: date
    status: str
    total_minutes: int
    explanation: str
    days: list[PlannedDayDetail]
    deferred: list[dict]
    missed_count: int
    created_at: datetime


class CompleteSessionRequest(BaseModel):
    minutes_actual: int | None = Field(default=None, ge=1, le=1440)


class SkipSessionRequest(BaseModel):
    reason: str | None = Field(default=None, max_length=500)


class RescheduleSessionRequest(BaseModel):
    to_date: date


class ResourcePublic(BaseModel):
    title: str
    kind: str
    minutes: int
    skill: str
    url: str
    note: str


class ConsistencyPublic(BaseModel):
    streak_days: int
    sessions_completed_14d: int
    minutes_14d: int
    completion_rate_14d: float
    explanation: str


class AssistRequest(BaseModel):
    action: str = Field(
        pattern="^(explain_plan|explain_task|shorten_plan|explain_progress|suggest_adjustments)$"
    )
    task_id: int | None = None
    minutes: int | None = Field(default=None, ge=5, le=1440)
    apply: bool = False


class AssistResponse(BaseModel):
    title: str
    body: str
    bullets: list[str] = []
    applied: bool = False
    changes: list[dict] = []
