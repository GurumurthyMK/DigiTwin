"""Notification application logic: idempotent writes + derived digest."""

import logging
from datetime import UTC, date, datetime, timedelta
from typing import Protocol

import httpx
from sqlalchemy import desc, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from digitwin.domains.notifications.models import Notification
from digitwin.domains.notifications.schemas import NotificationPublic
from digitwin.domains.opportunities.models import Opportunity, SavedOpportunity
from digitwin.domains.study.models import StudySession

logger = logging.getLogger("digitwin")


class DeliveryChannel(Protocol):
    """Creation (the inbox record) is separate from delivery. Channels are
    best-effort: a failing channel is logged and never breaks the request."""

    name: str

    def deliver(self, notification: Notification) -> bool: ...


class InAppChannel:
    """The inbox itself. Always succeeds — reading it IS the delivery."""

    name = "inapp"

    def deliver(self, notification: Notification) -> bool:
        return True


class WebhookPushChannel:
    """Generic push egress: POSTs the notification to PUSH_WEBHOOK_URL.

    No vendor SDK, no coupling — any receiver (push gateway, Slack-style
    webhook, automation) can consume the payload. Unconfigured by default.
    """

    name = "webhook"

    def __init__(self, url: str, timeout_s: int = 5) -> None:
        self.url = url
        self.timeout_s = timeout_s

    def deliver(self, notification: Notification) -> bool:
        try:
            with httpx.Client(timeout=self.timeout_s) as client:
                res = client.post(
                    self.url,
                    json={
                        "title": notification.title,
                        "body": notification.body,
                        "kind": notification.kind,
                        "link": notification.link,
                    },
                )
            return res.status_code < 400
        except httpx.HTTPError as e:
            logger.warning("push delivery failed", extra={"error": str(e)[:120]})
            return False


def channels() -> list[DeliveryChannel]:
    from digitwin.core.config import settings

    active: list[DeliveryChannel] = [InAppChannel()]
    if settings.push_webhook_url:
        active.append(WebhookPushChannel(settings.push_webhook_url))
    return active


def dispatch(notification: Notification) -> dict[str, bool]:
    outcomes: dict[str, bool] = {}
    for channel in channels():
        try:
            outcomes[channel.name] = channel.deliver(notification)
        except Exception as e:  # noqa: BLE001 — delivery must never raise
            logger.warning(
                "push delivery failed",
                extra={"channel": channel.name, "error": str(e)[:120]},
            )
            outcomes[channel.name] = False
    return outcomes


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
    dispatch(row)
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

    # Today's remaining work — one gentle reminder per day, mornings matter.
    remaining = db.scalar(
        select(func.count())
        .select_from(StudySession)
        .where(
            StudySession.user_id == user_id,
            StudySession.status.in_(("planned", "in_progress")),
            StudySession.scheduled_date == today,
        )
    )
    if remaining:
        minutes = db.scalar(
            select(func.sum(StudySession.minutes_planned)).where(
                StudySession.user_id == user_id,
                StudySession.status.in_(("planned", "in_progress")),
                StudySession.scheduled_date == today,
            )
        )
        row = notify(
            db,
            user_id,
            "reminder",
            f"Today: {remaining} sessions · {minutes or 0} min",
            "Your plan is ready. Start with the first item — it unlocks the rest.",
            link="/study?view=today",
            dedupe_key=f"today:{today.isoformat()}",
        )
        if row is not None:
            created.append(row)

    # Enrolled classes starting within 3 days.
    from digitwin.domains.learning.models import Class, Enrollment

    upcoming_classes = list(
        db.scalars(
            select(Class)
            .join(Enrollment, Enrollment.class_id == Class.id)
            .where(
                Enrollment.user_id == user_id,
                Enrollment.status == "enrolled",
                Class.status == "open",
                Class.starts_at >= datetime.now(UTC),
                Class.starts_at <= datetime.now(UTC) + timedelta(days=3),
            )
        )
    )
    for cls in upcoming_classes:
        row = notify(
            db,
            user_id,
            "class",
            f"Starting soon: {cls.title}",
            f"{cls.starts_at.strftime('%a %d %b, %H:%M')}.",
            link="/opportunities",
            dedupe_key=f"class-start:{cls.id}:{cls.starts_at.date().isoformat()}",
        )
        if row is not None:
            created.append(row)

    # Tutor sessions in the next 2 days.
    from digitwin.domains.learning.models import Tutor, TutorSession

    upcoming_tutoring = list(
        db.scalars(
            select(TutorSession).where(
                TutorSession.user_id == user_id,
                TutorSession.status == "requested",
                TutorSession.scheduled_at >= datetime.now(UTC),
                TutorSession.scheduled_at <= datetime.now(UTC) + timedelta(days=2),
            )
        )
    )
    for session in upcoming_tutoring:
        tutor = db.get(Tutor, session.tutor_id)
        row = notify(
            db,
            user_id,
            "tutor",
            f"Tutor session soon: {session.subject}",
            f"With {tutor.name if tutor else 'your tutor'} · {session.scheduled_at.strftime('%a %d %b, %H:%M')}.",
            link="/opportunities",
            dedupe_key=f"tutor-soon:{session.id}",
        )
        if row is not None:
            created.append(row)

    return [NotificationPublic.model_validate(r) for r in created]
