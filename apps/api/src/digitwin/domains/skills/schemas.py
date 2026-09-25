"""Skill contracts."""

from pydantic import BaseModel, ConfigDict, Field


class SkillPayload(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    confidence: int = Field(ge=0, le=100)


class SkillPublic(SkillPayload):
    model_config = ConfigDict(from_attributes=True)

    id: int
    source: str
