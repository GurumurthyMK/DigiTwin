"""Tutor and class application logic: discovery, requests, enrollment."""

from datetime import datetime
from typing import Protocol

from pydantic import BaseModel, Field, field_validator
from sqlalchemy import desc, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from digitwin.domains.learning.models import Class, Enrollment, Tutor, TutorSession
from digitwin.domains.learning.resources import LearningResource
from digitwin.domains.learning.schemas import (
    ClassPublic,
    EnrollmentPublic,
    TutorPublic,
    TutorSessionPublic,
)
from digitwin.domains.learning.seed import TUTORS, class_seeds
from digitwin.domains.notifications.service import notify
from digitwin.domains.skills.models import Skill


class TutorNotFoundError(Exception):
    pass


class TutorUnavailableError(Exception):
    pass


class SessionNotFoundError(Exception):
    pass


class ClassNotFoundError(Exception):
    pass


class ClassClosedError(Exception):
    pass


def seed_learning(db: Session) -> int:
    added = 0
    for entry in TUTORS:
        if db.scalar(select(Tutor).where(Tutor.name == entry["name"])) is None:
            db.add(Tutor(**entry))
            added += 1
    db.flush()
    tutor_ids = {t.name: t.id for t in db.scalars(select(Tutor))}
    for entry in class_seeds(tutor_ids):
        if db.scalar(select(Class).where(Class.title == entry["title"])) is None:
            db.add(Class(**entry))
            added += 1
    from digitwin.domains.study.resources import CATALOG

    for item in CATALOG:
        if (
            db.scalar(
                select(LearningResource).where(
                    LearningResource.title == item.title,
                    LearningResource.url == item.url,
                )
            )
            is None
        ):
            db.add(
                LearningResource(
                    title=item.title,
                    kind=item.kind,
                    source="curated",
                    url=item.url,
                    minutes=item.minutes,
                    skills=[item.skill],
                    difficulty="all",
                    note=item.note,
                )
            )
            added += 1
    if added:
        db.commit()
    return added


def list_resources(
    db: Session, skill: str | None = None, task_id: int | None = None, limit: int = 6
) -> list[LearningResource]:
    """Resources by skill match, then task-linked rows. Providers write the
    same shape, so ingestion never changes this contract."""
    rows = list(db.scalars(select(LearningResource).order_by(LearningResource.id)))
    if task_id is not None:
        rows = [r for r in rows if r.task_id == task_id] or rows
    if skill:
        needle = skill.lower()
        matched = [r for r in rows if needle in {s.lower() for s in (r.skills or [])}]
        rows = matched
    return rows[: max(1, min(limit, 20))]


def resources_for_task(
    db: Session, skill_name: str | None, task_id: int | None
) -> list[dict]:
    return [
        {
            "id": r.id,
            "title": r.title,
            "kind": r.kind,
            "source": r.source,
            "url": r.url,
            "minutes": r.minutes,
            "skills": list(r.skills or []),
            "difficulty": r.difficulty,
            "note": r.note,
        }
        for r in list_resources(db, skill=skill_name, task_id=task_id, limit=3)
    ]


def _match_note(tutor: Tutor, skill_names: set[str], interests: set[str]) -> str | None:
    overlap = {s.lower() for s in tutor.expertise} & skill_names
    if overlap:
        return f"Expert in your skills: {', '.join(sorted(overlap))}"
    shared = {s.lower() for s in tutor.subjects} & interests
    if shared:
        return f"Teaches your interests: {', '.join(sorted(shared))}"
    return None


def list_tutors(
    db: Session, user_id: int, subject: str | None = None, available_only: bool = True
) -> list[TutorPublic]:
    stmt = select(Tutor).order_by(desc(Tutor.rating))
    if available_only:
        stmt = stmt.where(Tutor.status == "available")
    tutors = list(db.scalars(stmt))
    skills = {
        s.name.lower()
        for s in db.scalars(select(Skill).where(Skill.user_id == user_id))
    }
    interests: set[str] = set()
    out: list[TutorPublic] = []
    if subject:
        tutors = [
            t for t in tutors if subject.lower() in {s.lower() for s in t.subjects}
        ]
    for tutor in tutors:
        public = TutorPublic.model_validate(tutor)
        public.match_note = _match_note(tutor, skills, interests)
        out.append(public)
    return out


def get_tutor(db: Session, user_id: int, tutor_id: int) -> TutorPublic:
    tutor = db.get(Tutor, tutor_id)
    if tutor is None:
        raise TutorNotFoundError
    skills = {
        s.name.lower()
        for s in db.scalars(select(Skill).where(Skill.user_id == user_id))
    }
    public = TutorPublic.model_validate(tutor)
    public.match_note = _match_note(tutor, skills, set())
    return public


def request_session(
    db: Session,
    user_id: int,
    tutor_id: int,
    subject: str,
    scheduled_at: datetime,
    duration_minutes: int,
    note: str | None,
    today: datetime,
) -> TutorSessionPublic:
    tutor = db.get(Tutor, tutor_id)
    if tutor is None:
        raise TutorNotFoundError
    if tutor.status != "available":
        raise TutorUnavailableError(f"{tutor.name} is not taking sessions right now.")
    if subject.lower() not in {s.lower() for s in tutor.subjects}:
        raise TutorUnavailableError(f"{tutor.name} does not teach {subject}.")
    if scheduled_at <= today:
        raise TutorUnavailableError("Sessions must be booked for the future.")
    row = TutorSession(
        tutor_id=tutor.id,
        user_id=user_id,
        subject=subject,
        scheduled_at=scheduled_at,
        duration_minutes=duration_minutes,
        note=note,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    notify(
        db,
        user_id,
        "tutor",
        f"Session requested with {tutor.name}",
        f"{subject} · {scheduled_at.strftime('%a %d %b, %H:%M')} · {duration_minutes} min. Awaiting confirmation.",
        link="/opportunities",
        dedupe_key=f"tutor-session:{row.id}",
    )
    public = TutorSessionPublic.model_validate(row)
    public.tutor_name = tutor.name
    return public


def my_sessions(db: Session, user_id: int) -> list[TutorSessionPublic]:
    rows = list(
        db.scalars(
            select(TutorSession)
            .where(TutorSession.user_id == user_id)
            .order_by(desc(TutorSession.scheduled_at))
        )
    )
    out: list[TutorSessionPublic] = []
    for row in rows:
        tutor = db.get(Tutor, row.tutor_id)
        public = TutorSessionPublic.model_validate(row)
        public.tutor_name = tutor.name if tutor else "Former tutor"
        out.append(public)
    return out


def cancel_session(db: Session, user_id: int, session_id: int) -> None:
    row = db.get(TutorSession, session_id)
    if row is None or row.user_id != user_id:
        raise SessionNotFoundError
    if row.status in ("completed", "cancelled"):
        raise SessionNotFoundError
    row.status = "cancelled"
    db.commit()


def _class_public(db: Session, row: Class, user_id: int) -> ClassPublic:
    enrollment = db.scalar(
        select(Enrollment).where(
            Enrollment.user_id == user_id, Enrollment.class_id == row.id
        )
    )
    tutor = db.get(Tutor, row.tutor_id) if row.tutor_id else None
    public = ClassPublic.model_validate(row)
    public.spots_left = max(0, row.capacity - row.enrolled_count)
    public.tutor_name = tutor.name if tutor else None
    public.enrollment_status = enrollment.status if enrollment else None
    return public


def list_classes(
    db: Session, user_id: int, include_closed: bool = False
) -> list[ClassPublic]:
    stmt = select(Class).order_by(Class.starts_at)
    if not include_closed:
        stmt = stmt.where(Class.status == "open")
    return [_class_public(db, row, user_id) for row in db.scalars(stmt)]


def get_class(db: Session, user_id: int, class_id: int) -> ClassPublic:
    row = db.get(Class, class_id)
    if row is None:
        raise ClassNotFoundError
    return _class_public(db, row, user_id)


def enroll(db: Session, user_id: int, class_id: int) -> EnrollmentPublic:
    row = db.get(Class, class_id)
    if row is None:
        raise ClassNotFoundError
    if row.status == "cancelled":
        raise ClassClosedError("This class was cancelled.")
    existing = db.scalar(
        select(Enrollment).where(
            Enrollment.user_id == user_id,
            Enrollment.class_id == class_id,
            Enrollment.status != "cancelled",
        )
    )
    if existing is not None:
        raise ClassClosedError("You are already enrolled (or waitlisted).")
    status = "enrolled" if row.enrolled_count < row.capacity else "waitlisted"
    enrollment = Enrollment(user_id=user_id, class_id=class_id, status=status)
    db.add(enrollment)
    if status == "enrolled":
        row.enrolled_count += 1
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise ClassClosedError("You are already enrolled (or waitlisted).") from None
    notify(
        db,
        user_id,
        "class",
        f"{'Enrolled' if status == 'enrolled' else 'Waitlisted'}: {row.title}",
        f"Starts {row.starts_at.strftime('%a %d %b, %H:%M')}.",
        link="/opportunities",
        dedupe_key=f"enroll:{user_id}:{class_id}",
    )
    return EnrollmentPublic(
        class_id=row.id, title=row.title, status=status, starts_at=row.starts_at
    )


def cancel_enrollment(db: Session, user_id: int, class_id: int) -> None:
    enrollment = db.scalar(
        select(Enrollment).where(
            Enrollment.user_id == user_id,
            Enrollment.class_id == class_id,
            Enrollment.status != "cancelled",
        )
    )
    if enrollment is None:
        raise ClassNotFoundError
    row = db.get(Class, class_id)
    was_enrolled = enrollment.status == "enrolled"
    enrollment.status = "cancelled"
    if was_enrolled and row is not None and row.enrolled_count > 0:
        row.enrolled_count -= 1
    db.commit()


def my_enrollments(db: Session, user_id: int) -> list[EnrollmentPublic]:
    rows = list(
        db.scalars(
            select(Enrollment).where(
                Enrollment.user_id == user_id, Enrollment.status != "cancelled"
            )
        )
    )
    out: list[EnrollmentPublic] = []
    for e in rows:
        row = db.get(Class, e.class_id)
        if row is None:
            continue
        out.append(
            EnrollmentPublic(
                class_id=row.id,
                title=row.title,
                status=e.status,
                starts_at=row.starts_at,
            )
        )
    return out


class ResourceImport(BaseModel):
    """Validated shape every ingestion provider must produce."""

    title: str = Field(min_length=1, max_length=300)
    kind: str = Field(pattern="^(video|reading|practice|docs|course)$")
    source: str = Field(min_length=1, max_length=120)
    url: str | None = Field(default=None, max_length=500)
    minutes: int = Field(ge=1, le=480)
    skills: list[str] = Field(min_length=1, max_length=5)
    difficulty: str = Field(
        default="all", pattern="^(beginner|intermediate|advanced|all)$"
    )
    note: str | None = Field(default=None, max_length=2000)

    @field_validator("skills")
    @classmethod
    def _clean_skills(cls, values: list[str]) -> list[str]:
        cleaned = [v.strip() for v in values if v.strip()]
        if not cleaned:
            raise ValueError("at least one skill is required")
        return cleaned


class ResourceProvider(Protocol):
    """Ingestion sources implement fetch(); import_resources validates."""

    name: str

    def fetch(self) -> list[dict]: ...


class CuratedProvider:
    """The built-in catalog, exposed as a provider like any other."""

    name = "curated"

    def fetch(self) -> list[dict]:
        from digitwin.domains.study.resources import CATALOG

        return [
            {
                "title": item.title,
                "kind": item.kind
                if item.kind in ("video", "reading", "practice", "docs")
                else "reading",
                "source": "curated",
                "url": item.url,
                "minutes": item.minutes,
                "skills": [item.skill],
                "difficulty": "all",
                "note": item.note,
            }
            for item in CATALOG
        ]


def import_resources(db: Session, provider: ResourceProvider) -> dict:
    """Validate every record, upsert by (title, url), report the outcome.

    Invalid records are collected, never persisted — a dirty provider
    cannot corrupt the catalog.
    """
    added = updated = 0
    errors: list[str] = []
    for index, raw in enumerate(provider.fetch()):
        try:
            record = ResourceImport.model_validate(raw)
        except Exception as e:  # noqa: BLE001 — provider data is untrusted
            errors.append(f"row {index}: {e}")
            continue
        existing = db.scalar(
            select(LearningResource).where(
                LearningResource.title == record.title,
                LearningResource.url == record.url,
            )
        )
        if existing is None:
            db.add(LearningResource(**record.model_dump()))
            added += 1
        else:
            for key, value in record.model_dump().items():
                setattr(existing, key, value)
            updated += 1
    db.commit()
    return {
        "provider": provider.name,
        "added": added,
        "updated": updated,
        "errors": errors,
    }
