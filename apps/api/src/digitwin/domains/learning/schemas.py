"""Learning contracts (tutors + classes)."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class TutorPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    headline: str
    bio: str | None
    subjects: list[str]
    expertise: list[str]
    hourly_rate: int | None
    rating: float
    total_sessions: int
    availability: list[str]
    status: str
    match_note: str | None = None


class TutorSessionRequest(BaseModel):
    subject: str = Field(min_length=1, max_length=120)
    scheduled_at: datetime
    duration_minutes: int = Field(default=60, ge=15, le=240)
    note: str | None = Field(default=None, max_length=500)


class TutorSessionPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    tutor_id: int
    tutor_name: str = ""
    subject: str
    scheduled_at: datetime
    duration_minutes: int
    status: str
    note: str | None


class ClassPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str | None
    subject: str
    level: str
    schedule: dict
    starts_at: datetime
    ends_at: datetime | None
    capacity: int
    enrolled_count: int
    spots_left: int = 0
    status: str
    tutor_name: str | None = None
    enrollment_status: str | None = None


class EnrollmentPublic(BaseModel):
    class_id: int
    title: str
    status: str
    starts_at: datetime
