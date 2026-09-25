"""Profile contracts."""

from pydantic import BaseModel, ConfigDict, Field


class ProfileUpdate(BaseModel):
    interests: list[str] | None = Field(default=None, max_length=20)
    experience_text: str | None = Field(default=None, max_length=4000)
    projects: list[str] | None = Field(default=None, max_length=20)
    weekday_hours: float | None = Field(default=None, ge=0, le=16)
    weekend_hours: float | None = Field(default=None, ge=0, le=16)
    preferred_windows: list[str] | None = Field(default=None, max_length=10)
    learning_formats: list[str] | None = Field(default=None, max_length=10)
    study_style: str | None = Field(default=None, max_length=120)


class ProfilePublic(ProfileUpdate):
    model_config = ConfigDict(from_attributes=True)

    interests: list[str] = []
    projects: list[str] = []
    weekday_hours: float = 0
    weekend_hours: float = 0
    preferred_windows: list[str] = []
    learning_formats: list[str] = []
    onboarding_completed: bool = False
