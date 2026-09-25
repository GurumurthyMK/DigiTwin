"""Analytics HTTP surface: overview aggregates + activity feed."""

from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from digitwin.core.deps import get_current_user, get_db
from digitwin.domains.analytics import service
from digitwin.domains.identity.models import User

router = APIRouter(prefix="/analytics", tags=["analytics"])

ACTIVITY_KINDS = (
    "session_completed",
    "session_skipped",
    "session_rescheduled",
    "session_started",
    "plan_generated",
    "plan_shortened",
)


@router.get("/overview")
def overview(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return service.overview(db, user.id, date.today())


@router.get("/activity")
def activity(
    kind: str | None = Query(default=None),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if kind is not None and kind not in ACTIVITY_KINDS:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Unknown activity kind '{kind}'",
        )
    items, total = service.activity_feed(db, user.id, kind, limit, offset)
    return {"items": items, "total": total, "limit": limit, "offset": offset}
