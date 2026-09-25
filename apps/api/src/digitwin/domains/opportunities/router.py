"""Opportunity HTTP surface: discover, detail, save, track."""

from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from digitwin.core.deps import get_current_user, get_db
from digitwin.domains.identity.models import User
from digitwin.domains.opportunities import service
from digitwin.domains.opportunities.schemas import MatchedOpportunity, SaveStatusPatch
from digitwin.domains.opportunities.service import (
    OPPORTUNITY_TYPES,
    OpportunityNotFoundError,
    SavedNotFoundError,
)

router = APIRouter(prefix="/opportunities", tags=["opportunities"])


@router.get("", response_model=list[MatchedOpportunity])
def discover(
    type: str | None = Query(
        default=None, description="internship | job | competition | scholarship | event"
    ),
    q: str | None = Query(default=None, max_length=120),
    include_expired: bool = False,
    sort: str = Query(default="relevance", pattern="^(relevance|deadline)$"),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if type is not None and type not in OPPORTUNITY_TYPES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Unknown type '{type}'",
        )
    return service.list_matched(
        db, user.id, date.today(), type, q, include_expired, True, sort
    )


@router.get("/saved", response_model=list[MatchedOpportunity])
def saved(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return service.list_saved(db, user.id, date.today())


@router.get("/{opportunity_id}", response_model=MatchedOpportunity)
def detail(
    opportunity_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return service.get_matched(db, user.id, opportunity_id, date.today())
    except OpportunityNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Opportunity not found"
        ) from None


@router.post("/{opportunity_id}/save", status_code=status.HTTP_204_NO_CONTENT)
def save_opportunity(
    opportunity_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        service.save(db, user.id, opportunity_id)
    except OpportunityNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Opportunity not found"
        ) from None


@router.delete("/{opportunity_id}/save", status_code=status.HTTP_204_NO_CONTENT)
def unsave_opportunity(
    opportunity_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        service.unsave(db, user.id, opportunity_id)
    except SavedNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Not in your saved list"
        ) from None


@router.patch("/{opportunity_id}/save", status_code=status.HTTP_204_NO_CONTENT)
def mark_saved(
    opportunity_id: int,
    payload: SaveStatusPatch,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        service.set_saved_status(db, user.id, opportunity_id, payload.status)
    except SavedNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Not in your saved list"
        ) from None
