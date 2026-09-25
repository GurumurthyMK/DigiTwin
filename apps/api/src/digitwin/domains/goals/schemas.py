"""Goal contracts."""

from pydantic import BaseModel, ConfigDict, Field


class GoalPayload(BaseModel):
    target_role: str = Field(min_length=1, max_length=200)
    domain: str | None = Field(default=None, max_length=200)
    outcome: str | None = Field(default=None, max_length=500)
    timeline_months: int = Field(ge=1, le=60)


class GoalPublic(GoalPayload):
    model_config = ConfigDict(from_attributes=True)

    id: int
