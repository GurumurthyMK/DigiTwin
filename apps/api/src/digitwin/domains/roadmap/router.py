"""Roadmap HTTP surface: generate / read / update / adapt."""

from datetime import date

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from digitwin.core.deps import get_current_user, get_db
from digitwin.domains.identity.models import User
from digitwin.domains.roadmap import service
from digitwin.domains.roadmap.schemas import (
    AdaptationApplyRequest,
    AdaptationRecommendation,
    RoadmapDetail,
    RoadmapSummary,
    TaskStatusPatch,
)
from digitwin.domains.roadmap.service import (
    RoadmapNotFoundError,
    TaskNotFoundError,
    TwinNotReadyError,
)

router = APIRouter(prefix="/roadmaps", tags=["roadmap"])


@router.post(
    "/generate", response_model=RoadmapDetail, status_code=status.HTTP_201_CREATED
)
def generate(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    try:
        return service.generate(db, user.id)
    except TwinNotReadyError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Complete onboarding before generating a roadmap.",
        ) from None


@router.get("/current", response_model=RoadmapDetail)
def current(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    try:
        return service.get_current(db, user.id)
    except RoadmapNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No roadmap yet — generate one first.",
        ) from None


@router.get("", response_model=list[RoadmapSummary])
def history(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return service.list_roadmaps(db, user.id)


@router.patch("/tasks/{task_id}", response_model=RoadmapDetail)
def update_task(
    task_id: int,
    payload: TaskStatusPatch,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return service.update_task(db, user.id, task_id, payload.status)
    except TaskNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Task not found"
        ) from None


@router.get("/current/timeline")
def timeline(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    try:
        return service.timeline(db, user.id, date.today())
    except RoadmapNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No roadmap yet — generate one first.",
        ) from None


@router.get("/current/adaptations", response_model=list[AdaptationRecommendation])
def adaptations(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    try:
        return service.recommend_adaptations(db, user.id)
    except RoadmapNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No roadmap yet — generate one first.",
        ) from None


@router.post("/current/adaptations/apply", response_model=RoadmapDetail)
def apply_adaptations(
    payload: AdaptationApplyRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return service.apply_adaptations(db, user.id, payload.recommendation_ids)
    except RoadmapNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No roadmap yet — generate one first.",
        ) from None
