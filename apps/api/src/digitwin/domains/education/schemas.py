"""Education contracts."""

from pydantic import BaseModel, ConfigDict, Field


class EducationPayload(BaseModel):
    university: str = Field(min_length=1, max_length=200)
    degree: str = Field(min_length=1, max_length=200)
    department: str = Field(min_length=1, max_length=200)
    year: int = Field(ge=1, le=8)
    semester: int = Field(ge=1, le=16)
    subjects: list[str] = Field(default_factory=list, max_length=30)


class EducationPublic(EducationPayload):
    model_config = ConfigDict(from_attributes=True)
