"""Twin response contracts."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict

from digitwin.domains.education.schemas import EducationPublic
from digitwin.domains.goals.schemas import GoalPublic
from digitwin.domains.profile.schemas import ProfilePublic


class SkillWithEvidence(BaseModel):
    id: int
    name: str
    confidence: int
    band: str
    evidence_confidence: str
    evidence: list[str]


class SnapshotPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    reason: str
    created_at: datetime


class TwinPublic(BaseModel):
    stage: str
    weekly_capacity_hours: float
    pace: dict
    strengths: list[str]
    development_areas: list[dict]
    stage_explanation: str
    capacity_explanation: str
    interests_note: str
    builder: str
    created_at: datetime
    updated_at: datetime
    latest_snapshot: SnapshotPublic | None = None


class TwinAggregate(BaseModel):
    twin: TwinPublic
    education: EducationPublic | None = None
    goal: GoalPublic | None = None
    profile: ProfilePublic | None = None
    skills: list[SkillWithEvidence] = []
    profile_completeness: float
