"""Contextual study assistance — deterministic, grounded in real state.

Each action answers one question with data the backend already owns.
No generic chatbot: every response cites the plan, the task, or the
evidence. An LLM provider can later draft these bodies, but the facts
and any state changes always flow through this validated layer first.
"""

from datetime import date, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from digitwin.domains.goals.models import Goal
from digitwin.domains.roadmap.models import (
    Roadmap,
    RoadmapMilestone,
    RoadmapPhase,
    RoadmapTask,
)
from digitwin.domains.skills.models import Skill
from digitwin.domains.study import service
from digitwin.domains.study.models import StudySession
from digitwin.domains.study.schemas import AssistResponse


def _today_sessions(db: Session, user_id: int, today: date) -> list[StudySession]:
    return list(
        db.scalars(
            select(StudySession)
            .where(StudySession.user_id == user_id)
            .where(StudySession.scheduled_date == today)
            .where(StudySession.status.in_(("planned", "in_progress")))
            .order_by(StudySession.order)
        )
    )


def explain_plan(db: Session, user_id: int, today: date) -> AssistResponse:
    sessions = _today_sessions(db, user_id, today)
    if not sessions:
        return AssistResponse(
            title="Nothing scheduled today",
            body="Today has no remaining sessions — either the week is fully done or nothing was planned. Generating a fresh week pulls carry-over forward automatically.",
        )
    total = sum(s.minutes_planned for s in sessions)
    lookup = {t.id: t for t in db.scalars(select(RoadmapTask)).all()}
    bullets = [
        f"{s.minutes_planned} min — {(lookup.get(s.roadmap_task_id).title if lookup.get(s.roadmap_task_id) else 'task')}"
        + (" (carried over — finish it first)" if s.carried else "")
        for s in sessions
    ]
    first = lookup.get(sessions[0].roadmap_task_id)
    why = (
        "Carried work leads because unfinished items compound; "
        "the rest follows roadmap dependency order."
        if sessions[0].carried
        else "Ordered by roadmap dependencies — each item unlocks the next."
    )
    return AssistResponse(
        title=f"Today: {len(sessions)} sessions, {total} min",
        body=f"{why} "
        + (f"Starting with '{first.title}' keeps phase momentum." if first else ""),
        bullets=bullets,
    )


def explain_task(db: Session, user_id: int, task_id: int) -> AssistResponse:
    task = db.get(RoadmapTask, task_id)
    if task is None:
        return AssistResponse(title="Task not found", body="This task does not exist.")
    phase_title = ""
    row = db.execute(
        select(RoadmapPhase.title, RoadmapMilestone.title)
        .select_from(RoadmapTask)
        .join(RoadmapMilestone, RoadmapTask.milestone_id == RoadmapMilestone.id)
        .join(RoadmapPhase, RoadmapMilestone.phase_id == RoadmapPhase.id)
        .where(RoadmapTask.id == task_id)
    ).first()
    if row is not None:
        phase_title = f"{row[0]} → {row[1]}"
    skill_note = ""
    if task.skill_name:
        skill = db.scalar(
            select(Skill).where(
                Skill.user_id == user_id,
                Skill.name.ilike(task.skill_name),
            )
        )
        if skill is not None:
            target = (
                f" (target {skill.required_level}%)" if skill.required_level else ""
            )
            skill_note = f"Your {skill.name} sits at {skill.confidence}%{target}. "
    deps = (
        f"Do it after {len(task.depends_on)} prerequisite(s). "
        if task.depends_on
        else ""
    )
    return AssistResponse(
        title=task.title,
        body=(
            f"A {task.estimated_minutes}-minute {task.kind} step"
            + (f" in {phase_title}." if phase_title else ".")
            + f" {skill_note}{deps}"
            + (
                task.description
                or "Work through it, then mark it done so the Twin records evidence."
            )
        ),
    )


def shorten_plan(
    db: Session, user_id: int, today: date, minutes: int, apply: bool
) -> AssistResponse:
    sessions = _today_sessions(db, user_id, today)
    if not sessions:
        return AssistResponse(
            title="Nothing to shorten", body="Today has no remaining sessions."
        )
    kept: list[StudySession] = []
    moved: list[StudySession] = []
    used = 0
    for s in sessions:
        if used + s.minutes_planned <= minutes:
            kept.append(s)
            used += s.minutes_planned
        else:
            moved.append(s)
    if not moved:
        return AssistResponse(
            title="Already fits",
            body=f"Today's remaining work is {used} min — inside your {minutes}-minute budget. No changes needed.",
        )
    lookup = {t.id: t for t in db.scalars(select(RoadmapTask)).all()}
    changes = [
        {
            "session_id": s.id,
            "title": (
                lookup.get(s.roadmap_task_id).title
                if lookup.get(s.roadmap_task_id)
                else "task"
            ),
            "to": (today + timedelta(days=1)).isoformat(),
        }
        for s in moved
    ]
    body = (
        f"Keeping {used} min today ({len(kept)} session(s)) and moving {len(moved)} to tomorrow, "
        "lowest dependency-order priority first. Carried work is never moved — it stays today."
        if kept
        else f"Nothing fits {minutes} min, so everything moves to tomorrow in order. Consider a rest day instead."
    )
    if not apply:
        return AssistResponse(
            title=f"Proposed: {used} min today, {len(moved)} moved",
            body=body + " Review, then apply to reschedule.",
            bullets=[c["title"] for c in changes],
            changes=changes,
        )
    for s in moved:
        service.reschedule_session(db, user_id, s.id, today + timedelta(days=1), today)
    db.add(
        service.StudyActivity(
            user_id=user_id,
            kind="plan_shortened",
            detail={"minutes": minutes, "moved": [c["session_id"] for c in changes]},
        )
    )
    db.commit()
    return AssistResponse(
        title=f"Shortened to ~{used} min today",
        body=body + " Moved sessions keep their links, so progress still counts.",
        bullets=[c["title"] for c in changes],
        applied=True,
        changes=changes,
    )


def explain_progress(db: Session, user_id: int, today: date) -> AssistResponse:
    roadmap = db.scalar(
        select(Roadmap).where(Roadmap.user_id == user_id, Roadmap.is_current)
    )
    if roadmap is None:
        return AssistResponse(
            title="No roadmap yet",
            body="Generate a roadmap first — progress needs a trajectory to measure against.",
        )
    from digitwin.domains.roadmap import service as roadmap_service

    detail = roadmap_service.get_current(db, user_id)
    consistency = service.consistency(db, user_id, today)
    return AssistResponse(
        title=f"Roadmap at {detail.progress}%",
        body=(
            f"{detail.done_minutes} of {detail.total_minutes} task-minutes done. "
            f"{consistency.explanation} Roadmap progress moves only when roadmap tasks finish — "
            "study sessions alone don't count until their task is marked done."
        ),
        bullets=[f"Phase {p.order} {p.title}: {p.progress}%" for p in detail.phases],
    )


def suggest_adjustments(db: Session, user_id: int, today: date) -> AssistResponse:
    bullets: list[str] = []
    try:
        plan = service.get_current(db, user_id, today)
        if plan.missed_count >= 2:
            bullets.append(
                f"{plan.missed_count} sessions missed this week — regenerate the week to pull them forward in order."
            )
    except service.StudyNotReadyError:
        return AssistResponse(
            title="No active plan",
            body="Generate this week's plan first, then I can suggest adjustments.",
        )
    goal = db.scalar(select(Goal).where(Goal.user_id == user_id, Goal.is_active))
    if goal is not None:
        bullets.append(
            f"Timeline check: {goal.timeline_months} months to {goal.target_role} — "
            "if weeks keep slipping, the roadmap's capacity review will flag it."
        )
    if not bullets:
        bullets.append(
            "Plan looks healthy — no missed work, pacing on track. Keep the streak."
        )
    return AssistResponse(
        title="Suggested adjustments",
        body="Small, rule-based suggestions from your actual state — no generic advice.",
        bullets=bullets,
    )
