"""Opportunity contracts."""

from datetime import date

from pydantic import BaseModel, ConfigDict, Field


class OpportunityPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    type: str
    organization: str
    location: str
    remote: bool
    deadline: date | None
    required_skills: list[dict]
    nice_skills: list[str]
    min_year: int | None
    description: str | None
    source: str
    source_url: str | None
    status: str
    expired: bool = False
    saved: bool = False
    saved_status: str | None = None


class MatchedOpportunity(OpportunityPublic):
    relevance: int
    eligible: bool
    ineligible_reason: str | None = None
    because: list[str] = []
    gaps: list[str] = []


class SaveStatusPatch(BaseModel):
    status: str = Field(pattern="^(saved|applied|dismissed)$")
