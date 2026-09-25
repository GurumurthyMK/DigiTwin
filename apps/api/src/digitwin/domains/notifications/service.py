"""Notification application logic: idempotent writes + derived digest."""

from datetime import UTC, date, datetime, timedelta

from sqlalchemy import desc, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from digitwin.domains.notifications.models import Notification
from digitwin.domains.notifications.schemas import NotificationPublic
from digitwin.domains.opportunities.models import Opportunity, SavedOpportunity
from digitwin.domains.study.models import StudySession


def notify(
    db: Session,
    user_id: int,
    kind: str,
    title: str,
    body: str | None = None,
    link: str | None = None,
    dedupe_key: str | None = None,
) -> Notification | None:
    """Create unless the dedupe key already exists. Returns None on duplicate."""
    row = Notification(
        user_id=user_id,
        kind=kind,
        title=title,
        body=body,
        link=link,
        dedupe_key=dedupe_key or f"{kind}:{title}",
    )
    db.add(row)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        return None
    db.refresh(row)
    return row


def list_notifications(
    db: Session, user_id: int, unread_only: bool = False
) -> list[NotificationPublic]:
    stmt = select(Notification).where(Notification.user_id == user_id)
    if unread_only:
        stmt = stmt.where(Notification.read_at.is_(None))
    rows = list(db.scalars(stmt.order_by(desc(Notification.id)).limit(50)))
    return [NotificationPublic.model_validate(r) for r in rows]


def unread_count(db: Session, user_id: int) -> int:
    return (
        db.scalar(
            select(func.count())
            .select_from(Notification)
            .where(Notification.user_id == user_id, Notification.read_at.is_(None))
        )
        or 0
    )


def mark_read(db: Session, user_id: int, notification_id: int) -> bool:
    row = db.get(Notification, notification_id)
    if row is None or row.user_id != user_id:
        return False
    row.read_at = datetime.now(UTC)
    db.commit()
    return True


def mark_all_read(db: Session, user_id: int) -> int:
    rows = list(
        db.scalars(
            select(Notification).where(
                Notification.user_id == user_id, Notification.read_at.is_(None)
            )
        )
    )
    now = datetime.now(UTC)
    for row in rows:
        row.read_at = now
    db.commit()
    return len(rows)


def digest(db: Session, user_id: int, today: date) -> list[NotificationPublic]:
    """Derive time-sensitive notifications. Safe to call on every app open."""
    created: list[Notification] = []

    # Saved (or high-potential) opportunities with deadlines in the next 7 days.
    soon = today + timedelta(days=7)
    opps = list(
        db.scalars(
            select(Opportunity).where(
                Opportunity.status == "active",
                Opportunity.deadline.is_not(None),
                Opportunity.deadline >= today,
                Opportunity.deadline <= soon,
            )
        )
    )
    saved_ids = {
        r.opportunity_id
        for r in db.scalars(
            select(SavedOpportunity).where(SavedOpportunity.user_id == user_id)
        )
    }
    for opp in opps:
        if opp.id not in saved_ids:
            continue
        assert opp.deadline is not None
        days_left = (opp.deadline - today).days
        row = notify(
            db,
            user_id,
            "deadline",
            f"Deadline in {days_left}d: {opp.title}",
            f"{opp.organization} · due {opp.deadline.isoformat()}. Your saved item needs attention.",
            link=f"/opportunities?focus={opp.id}",
            dedupe_key=f"deadline:{opp.id}:{opp.deadline.isoformat()}",
        )
        if row is not None:
            created.append(row)

    # Missed study sessions this week.
    missed = db.scalar(
        select(func.count())
        .select_from(StudySession)
        .where(
            StudySession.user_id == user_id,
            StudySession.status.in_(("planned", "in_progress")),
            StudySession.scheduled_date < today,
            StudySession.scheduled_date >= today - timedelta(days=7),
        )
    )
    if missed and missed >= 2:
        row = notify(
            db,
            user_id,
            "study",
            f"{missed} sessions missed this week",
            "Replan the week to pull them forward in dependency order.",
            link="/study",
            dedupe_key=f"missed:{today.isoformat()}:{missed}",
        )
        if row is not None:
            created.append(row)

    return [NotificationPublic.model_validate(r) for r in created]
