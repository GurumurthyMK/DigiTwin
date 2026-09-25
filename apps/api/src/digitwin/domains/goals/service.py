"""Goal application logic: milestones derived from the current roadmap."""

from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from digitwin.domains.goals.milestones import GoalMilestone
from digitwin.domains.goals.models import Goal
from digitwin.domains.roadmap.models import RoadmapPhase


def sync_goal_milestones(
    db: Session, user_id: int, goal_id: int, roadmap_id: int
) -> None:
    """Mirror the roadmap's phases as the goal's milestones.

    Old milestones retire (history preserved); statuses roll up from the
    linked phase on read, so goal progress can never disagree with the
    roadmap it mirrors.
    """
    for old in db.scalars(
        select(GoalMilestone).where(
            GoalMilestone.user_id == user_id,
            GoalMilestone.goal_id == goal_id,
            GoalMilestone.is_active,
        )
    ):
        old.is_active = False
    phases = list(
        db.scalars(
            select(RoadmapPhase)
            .where(RoadmapPhase.roadmap_id == roadmap_id)
            .order_by(RoadmapPhase.order)
        )
    )
    for phase in phases:
        db.add(
            GoalMilestone(
                user_id=user_id,
                goal_id=goal_id,
                roadmap_id=roadmap_id,
                roadmap_phase_id=phase.id,
                title=phase.title,
                order=phase.order,
            )
        )
    db.flush()


def list_milestones(db: Session, user_id: int) -> list[dict] | None:
    """Current goal's milestones with rolled-up status, or None without a goal."""
    goal = db.scalar(
        select(Goal)
        .where(Goal.user_id == user_id, Goal.is_active)
        .order_by(desc(Goal.id))
    )
    if goal is None:
        return None
    rows = list(
        db.scalars(
            select(GoalMilestone)
            .where(
                GoalMilestone.user_id == user_id,
                GoalMilestone.goal_id == goal.id,
                GoalMilestone.is_active,
            )
            .order_by(GoalMilestone.order)
        )
    )
    from digitwin.domains.roadmap import service as roadmap_service
    from digitwin.domains.roadmap.service import RoadmapNotFoundError

    try:
        detail = roadmap_service.get_current(db, user_id)
    except RoadmapNotFoundError:
        detail = None
    by_phase = {p.id: p for p in detail.phases} if detail else {}
    out = []
    for row in rows:
        match = by_phase.get(row.roadmap_phase_id) if row.roadmap_phase_id else None
        out.append(
            {
                "id": row.id,
                "title": row.title,
                "order": row.order,
                "status": match.status if match else "pending",
                "progress": match.progress if match else 0.0,
                "roadmap_phase_id": row.roadmap_phase_id,
            }
        )
    return out
