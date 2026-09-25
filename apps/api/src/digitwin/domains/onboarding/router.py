"""Onboarding HTTP surface: status gate + guided completion."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from digitwin.core.deps import get_current_user, get_db
from digitwin.domains.identity.models import User
from digitwin.domains.onboarding import service
from digitwin.domains.onboarding.schemas import (
    OnboardingPayload,
    OnboardingResult,
    OnboardingStatus,
)

router = APIRouter(prefix="/onboarding", tags=["onboarding"])


@router.get("/status", response_model=OnboardingStatus)
def status(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return service.get_status(db, user.id)


@router.post("/complete", response_model=OnboardingResult, status_code=201)
def complete(
    payload: OnboardingPayload,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return service.complete(db, user.id, payload)
