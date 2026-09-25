"""Learning HTTP surface: tutors, sessions, classes, enrollments."""

from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from digitwin.core.deps import get_current_user, get_db
from digitwin.domains.identity.models import User
from digitwin.domains.learning import service
from digitwin.domains.learning.schemas import (
    ClassPublic,
    EnrollmentPublic,
    TutorPublic,
    TutorSessionPublic,
    TutorSessionRequest,
)
from digitwin.domains.learning.service import (
    ClassClosedError,
    ClassNotFoundError,
    SessionNotFoundError,
    TutorNotFoundError,
    TutorUnavailableError,
)

tutors_router = APIRouter(prefix="/tutors", tags=["tutors"])
classes_router = APIRouter(prefix="/classes", tags=["classes"])
resources_router = APIRouter(prefix="/learning", tags=["learning"])


@resources_router.get("/resources")
def list_learning_resources(
    skill: str | None = Query(default=None, max_length=120),
    task_id: int | None = Query(default=None),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    del user
    rows = service.list_resources(db, skill, task_id)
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
        for r in rows
    ]


@tutors_router.get("", response_model=list[TutorPublic])
def discover_tutors(
    subject: str | None = Query(default=None, max_length=120),
    available_only: bool = True,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return service.list_tutors(db, user.id, subject, available_only)


@tutors_router.get("/sessions/mine", response_model=list[TutorSessionPublic])
def my_tutor_sessions(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    return service.my_sessions(db, user.id)


@tutors_router.get("/{tutor_id}", response_model=TutorPublic)
def tutor_detail(
    tutor_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    try:
        return service.get_tutor(db, user.id, tutor_id)
    except TutorNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Tutor not found"
        ) from None


@tutors_router.post(
    "/{tutor_id}/request",
    response_model=TutorSessionPublic,
    status_code=status.HTTP_201_CREATED,
)
def request_tutor_session(
    tutor_id: int,
    payload: TutorSessionRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return service.request_session(
            db,
            user.id,
            tutor_id,
            payload.subject.strip(),
            payload.scheduled_at,
            payload.duration_minutes,
            payload.note,
            datetime.now(UTC),
        )
    except TutorNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Tutor not found"
        ) from None
    except TutorUnavailableError as e:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail=str(e)
        ) from None


@tutors_router.delete("/sessions/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
def cancel_tutor_session(
    session_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        service.cancel_session(db, user.id, session_id)
    except SessionNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Session not found"
        ) from None


@classes_router.get("", response_model=list[ClassPublic])
def discover_classes(
    include_closed: bool = False,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return service.list_classes(db, user.id, include_closed)


@classes_router.get("/mine", response_model=list[EnrollmentPublic])
def my_classes(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return service.my_enrollments(db, user.id)


@classes_router.get("/{class_id}", response_model=ClassPublic)
def class_detail(
    class_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    try:
        return service.get_class(db, user.id, class_id)
    except ClassNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Class not found"
        ) from None


@classes_router.post(
    "/{class_id}/enroll",
    response_model=EnrollmentPublic,
    status_code=status.HTTP_201_CREATED,
)
def enroll_class(
    class_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    try:
        return service.enroll(db, user.id, class_id)
    except ClassNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Class not found"
        ) from None
    except ClassClosedError as e:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail=str(e)
        ) from None


@classes_router.delete("/{class_id}/enroll", status_code=status.HTTP_204_NO_CONTENT)
def leave_class(
    class_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    try:
        service.cancel_enrollment(db, user.id, class_id)
    except ClassNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Enrollment not found"
        ) from None
