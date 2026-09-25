"""Onboarding contracts: one guided payload covering reality + future + time."""

from pydantic import BaseModel, Field

from digitwin.domains.education.schemas import EducationPayload
from digitwin.domains.goals.schemas import GoalPayload
from digitwin.domains.skills.schemas import SkillPayload


class CurrentStatePayload(BaseModel):
    interests: list[str] = Field(default_factory=list, max_length=20)
    experience_text: str | None = Field(default=None, max_length=4000)
    projects: list[str] = Field(default_factory=list, max_length=20)


class AvailabilityPayload(BaseModel):
    weekday_hours: float = Field(ge=0, le=16)
    weekend_hours: float = Field(ge=0, le=16)
    preferred_windows: list[str] = Field(default_factory=list, max_length=10)


class PreferencesPayload(BaseModel):
    learning_formats: list[str] = Field(default_factory=list, max_length=10)
    study_style: str | None = Field(default=None, max_length=120)


class OnboardingPayload(BaseModel):
    education: EducationPayload
    skills: list[SkillPayload] = Field(min_length=1, max_length=30)
    goal: GoalPayload
    current_state: CurrentStatePayload = CurrentStatePayload()
    availability: AvailabilityPayload
    preferences: PreferencesPayload = PreferencesPayload()


class OnboardingStatus(BaseModel):
    completed: bool
    profile_completeness: float = 0.0


class OnboardingResult(BaseModel):
    twin_stage: str
    snapshot_id: int
    snapshot_reason: str
