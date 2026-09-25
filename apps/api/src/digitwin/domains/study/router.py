"""Study HTTP surface: plans, sessions, consistency, resources, assist."""

from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from digitwin.core.deps import get_current_user, get_db
from digitwin.domains.identity.models import User
from digitwin.domains.study import assist, service
from digitwin.domains.study.schemas import (
    AssistRequest,
    AssistResponse,
    CompleteSessionRequest,
    ConsistencyPublic,
    GeneratePlanRequest,
    PlanDetail,
    RescheduleSessionRequest,
    ResourcePublic,
    SessionItem,
    SkipSessionRequest,
)
from digitwin.domains.study.service import (
    SessionNotFoundError,
    SessionStateError,
    StudyNotReadyError,
)

router = APIRouter(prefix="/study", tags=["study"])


def _today() -> date:
    return date.today()


@router.post(
    "/plans/generate", response_model=PlanDetail, status_code=status.HTTP_201_CREATED
)
def generate_plan(
    payload: GeneratePlanRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return service.generate_week(db, user.id, payload.week_start, _today())
    except StudyNotReadyError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Generate a roadmap before planning study weeks.",
        ) from None


@router.get("/plans", response_model=PlanDetail)
def read_week(
    week_start: date = Query(description="Any date inside the target week"),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return service.get_week(db, user.id, week_start, _today())
    except StudyNotReadyError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No active plan that week — generate one first.",
        ) from None


@router.get("/plans/history")
def plan_history(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return service.list_plans(db, user.id, _today())


@router.get("/today")
def today(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    try:
        return service.today_plan(db, user.id, _today())
    except StudyNotReadyError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Generate a roadmap before planning study days.",
        ) from None


@router.get("/plans/current", response_model=PlanDetail)
def current_plan(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    try:
        return service.get_current(db, user.id, _today())
    except StudyNotReadyError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No active plan this week — generate one first.",
        ) from None


@router.get("/sessions/{session_id}", response_model=SessionItem)
def read_session(
    session_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return service.session_detail(db, user.id, session_id, _today())
    except SessionNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Session not found"
        ) from None


@router.post("/sessions/{session_id}/start", response_model=SessionItem)
def start_session(
    session_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        service.start_session(db, user.id, session_id)
        return service.session_detail(db, user.id, session_id, _today())
    except SessionNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Session not found"
        ) from None
    except SessionStateError as e:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail=str(e)
        ) from None


@router.post("/sessions/{session_id}/complete", response_model=PlanDetail)
def complete_session(
    session_id: int,
    payload: CompleteSessionRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return service.complete_session(db, user.id, session_id, payload.minutes_actual)
    except SessionNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Session not found"
        ) from None
    except SessionStateError as e:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail=str(e)
        ) from None


@router.post("/sessions/{session_id}/skip", response_model=PlanDetail)
def skip_session(
    session_id: int,
    payload: SkipSessionRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return service.skip_session(db, user.id, session_id, payload.reason)
    except SessionNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Session not found"
        ) from None
    except SessionStateError as e:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail=str(e)
        ) from None


@router.post("/sessions/{session_id}/reschedule", response_model=PlanDetail)
def reschedule_session(
    session_id: int,
    payload: RescheduleSessionRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return service.reschedule_session(
            db, user.id, session_id, payload.to_date, _today()
        )
    except SessionNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Session not found"
        ) from None
    except SessionStateError as e:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail=str(e)
        ) from None


@router.get("/consistency", response_model=ConsistencyPublic)
def read_consistency(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    return service.consistency(db, user.id, _today())


@router.get("/resources", response_model=list[ResourcePublic])
def read_resources(
    skill: str | None = Query(default=None, max_length=120),
    user: User = Depends(get_current_user),
):
    del user
    return service.resources(skill)


@router.post("/assist", response_model=AssistResponse)
def assist_action(
    payload: AssistRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    today = _today()
    if payload.action == "explain_plan":
        return assist.explain_plan(db, user.id, today)
    if payload.action == "explain_task":
        if payload.task_id is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="task_id is required for explain_task",
            )
        return assist.explain_task(db, user.id, payload.task_id)
    if payload.action == "shorten_plan":
        if payload.minutes is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="minutes is required for shorten_plan",
            )
        return assist.shorten_plan(db, user.id, today, payload.minutes, payload.apply)
    if payload.action == "explain_progress":
        return assist.explain_progress(db, user.id, today)
    return assist.suggest_adjustments(db, user.id, today)
