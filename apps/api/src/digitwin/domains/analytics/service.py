"""Analytics domain: read-only aggregates over owned event history.

Every series is derived from append-only tables (activities, signals,
snapshots) with the derivation stated in the response. Nothing here is
sampled, smoothed, or estimated beyond what the labels disclose.
"""

from datetime import date, timedelta

from sqlalchemy import desc, func, select
from sqlalchemy.orm import Session

from digitwin.domains.roadmap import service as roadmap_service
from digitwin.domains.roadmap.service import RoadmapNotFoundError
from digitwin.domains.skills.models import Skill
from digitwin.domains.study import service as study_service
from digitwin.domains.study.models import StudyActivity
from digitwin.domains.twin.models import TwinSignal, TwinSnapshot


def study_days(db: Session, user_id: int, today: date, days: int = 30) -> list[dict]:
    since = today - timedelta(days=days - 1)
    rows = db.execute(
        select(func.date(StudyActivity.created_at), func.sum(StudyActivity.minutes))
        .where(
            StudyActivity.user_id == user_id,
            StudyActivity.kind == "session_completed",
            func.date(StudyActivity.created_at) >= since,
        )
        .group_by(func.date(StudyActivity.created_at))
        .order_by(func.date(StudyActivity.created_at))
    ).all()
    by_day = {str(day): int(total or 0) for day, total in rows}
    return [
        {
            "date": (since + timedelta(days=i)).isoformat(),
            "minutes": by_day.get((since + timedelta(days=i)).isoformat(), 0),
        }
        for i in range(days)
    ]


def skill_series(db: Session, user_id: int, limit: int = 200) -> list[dict]:
    """Per-skill confidence trail: onboarding baseline + completion nudges."""
    signals = list(
        db.scalars(
            select(TwinSignal)
            .where(
                TwinSignal.user_id == user_id,
                TwinSignal.kind.in_(("skill_self_assessment", "study_completion")),
            )
            .order_by(TwinSignal.created_at)
            .limit(limit * 4)
        )
    )
    baselines: dict[str, int] = {}
    trails: dict[str, list[dict]] = {}
    for signal in signals:
        label = signal.label.split(" — ")[0]
        value = signal.detail.get("after", signal.detail.get("confidence"))
        if not isinstance(value, int):
            continue
        if signal.kind == "skill_self_assessment":
            baselines[label] = value
        trails.setdefault(label, []).append(
            {"t": signal.created_at.isoformat(), "confidence": value}
        )
    series = []
    for name, points in trails.items():
        capped = points[:limit]
        series.append(
            {
                "name": name,
                "baseline": baselines.get(name),
                "current": capped[-1]["confidence"],
                "delta": capped[-1]["confidence"]
                - (baselines.get(name, capped[0]["confidence"])),
                "points": capped,
            }
        )
    series.sort(key=lambda s: s["delta"], reverse=True)
    return series


def progress_history(
    db: Session, user_id: int, today: date, days: int = 30
) -> list[dict]:
    """Cumulative finished minutes by day against the current roadmap total.

    Uses actual completed minutes (not estimates), so the curve can sit
    below the roadmap's estimate-based progress — the label says so.
    """
    try:
        detail = roadmap_service.get_current(db, user_id)
    except RoadmapNotFoundError:
        return []
    total = detail.total_minutes or 1
    since = today - timedelta(days=days - 1)
    rows = db.execute(
        select(func.date(StudyActivity.created_at), func.sum(StudyActivity.minutes))
        .where(
            StudyActivity.user_id == user_id,
            StudyActivity.kind == "session_completed",
            func.date(StudyActivity.created_at) >= since,
        )
        .group_by(func.date(StudyActivity.created_at))
        .order_by(func.date(StudyActivity.created_at))
    ).all()
    by_day = {str(day): int(minutes or 0) for day, minutes in rows}
    cumulative = 0
    out = []
    for i in range(days):
        day = (since + timedelta(days=i)).isoformat()
        cumulative += by_day.get(day, 0)
        out.append(
            {
                "date": day,
                "minutes": cumulative,
                "progress": round(cumulative / total * 100, 1),
            }
        )
    return out


def overview(db: Session, user_id: int, today: date) -> dict:
    consistency = study_service.consistency(db, user_id, today)
    try:
        detail = roadmap_service.get_current(db, user_id)
        roadmap = {
            "progress": detail.progress,
            "done_minutes": detail.done_minutes,
            "total_minutes": detail.total_minutes,
            "phases": [
                {"title": p.title, "progress": p.progress, "status": p.status}
                for p in detail.phases
            ],
        }
    except RoadmapNotFoundError:
        roadmap = None
    skills_tracked = db.scalar(
        select(func.count()).select_from(Skill).where(Skill.user_id == user_id)
    )
    snapshots = db.scalar(
        select(func.count())
        .select_from(TwinSnapshot)
        .where(TwinSnapshot.user_id == user_id)
    )
    sessions = db.scalar(
        select(func.count())
        .select_from(StudyActivity)
        .where(
            StudyActivity.user_id == user_id, StudyActivity.kind == "session_completed"
        )
    )
    days = study_days(db, user_id, today)
    return {
        "study_days": days,
        "minutes_30d": sum(d["minutes"] for d in days),
        "skill_series": skill_series(db, user_id),
        "progress_history": progress_history(db, user_id, today),
        "roadmap": roadmap,
        "consistency": {
            "streak_days": consistency.streak_days,
            "sessions_completed_14d": consistency.sessions_completed_14d,
            "minutes_14d": consistency.minutes_14d,
            "completion_rate_14d": consistency.completion_rate_14d,
            "explanation": consistency.explanation,
        },
        "totals": {
            "sessions_completed": sessions or 0,
            "skills_tracked": skills_tracked or 0,
            "snapshots": snapshots or 0,
        },
    }


def activity_feed(
    db: Session, user_id: int, kind: str | None, limit: int, offset: int
) -> tuple[list[dict], int]:
    stmt = select(StudyActivity).where(StudyActivity.user_id == user_id)
    if kind:
        stmt = stmt.where(StudyActivity.kind == kind)
    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    rows = list(
        db.scalars(stmt.order_by(desc(StudyActivity.id)).limit(limit).offset(offset))
    )
    return (
        [
            {
                "id": a.id,
                "kind": a.kind,
                "minutes": a.minutes,
                "detail": a.detail,
                "created_at": a.created_at.isoformat() if a.created_at else None,
            }
            for a in rows
        ],
        total or 0,
    )
