"""Twin HTTP surface: current aggregate + snapshot history."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from digitwin.core.deps import get_current_user, get_db
from digitwin.domains.identity.models import User
from digitwin.domains.twin import service
from digitwin.domains.twin.schemas import SnapshotPublic, TwinAggregate
from digitwin.domains.twin.service import SnapshotNotFoundError

router = APIRouter(prefix="/twin", tags=["twin"])


@router.get("", response_model=TwinAggregate)
def read_twin(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    aggregate = service.get_aggregate(db, user.id)
    if aggregate is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No Digital Twin yet — complete onboarding first.",
        )
    return aggregate


@router.get("/snapshots", response_model=list[SnapshotPublic])
def read_snapshots(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    return service.list_snapshots(db, user.id)


@router.get("/snapshots/{snapshot_id}")
def read_snapshot(
    snapshot_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return service.get_snapshot(db, user.id, snapshot_id)
    except SnapshotNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Snapshot not found"
        ) from None


@router.get("/signals")
def read_signals(
    limit: int = 50,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return service.list_signals(db, user.id, max(1, min(limit, 200)))
