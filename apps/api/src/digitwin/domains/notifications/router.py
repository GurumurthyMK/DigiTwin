"""Notification HTTP surface: list, read, digest."""

from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from digitwin.core.deps import get_current_user, get_db
from digitwin.domains.identity.models import User
from digitwin.domains.notifications import service
from digitwin.domains.notifications.schemas import NotificationPublic, UnreadCount

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("", response_model=list[NotificationPublic])
def list_all(
    unread_only: bool = Query(default=False),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return service.list_notifications(db, user.id, unread_only)


@router.get("/unread-count", response_model=UnreadCount)
def count(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return UnreadCount(unread=service.unread_count(db, user.id))


@router.post("/digest", response_model=list[NotificationPublic])
def run_digest(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return service.digest(db, user.id, date.today())


@router.patch("/{notification_id}/read", status_code=status.HTTP_204_NO_CONTENT)
def read_one(
    notification_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not service.mark_read(db, user.id, notification_id):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found"
        ) from None


@router.post("/read-all", status_code=status.HTTP_204_NO_CONTENT)
def read_all(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    service.mark_all_read(db, user.id)
