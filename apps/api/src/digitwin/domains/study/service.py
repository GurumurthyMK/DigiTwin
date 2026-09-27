"""Study application logic: planning, sessions, evidence, consistency, assist.

Study consumes the roadmap and produces Twin evidence — the
Roadmap → Plan → Activity → Twin loop. Skill confidence nudges on
completion are explicit and capped: +2 per finished session, never below
the current estimate and never above the roadmap target (or 100 without
one), always trailed by a TwinSignal.
"""

from datetime import UTC, date, datetime, timedelta

from sqlalchemy import desc, func, select
from sqlalchemy.orm import Session

from digitwin.domains.profile.models import Profile
from digitwin.domains.roadmap.models import (
    Roadmap,
    RoadmapMilestone,
    RoadmapPhase,
    RoadmapTask,
)
from digitwin.domains.skills.models import Skill
from digitwin.domains.study import planner
from digitwin.domains.study.models import StudyActivity, StudyPlan, StudySession
from digitwin.domains.study.resources import for_skill
from digitwin.domains.study.schemas import (
    ConsistencyPublic,
    PlanDetail,
    PlannedDayDetail,
    ResourcePublic,
    SessionItem,
)
from digitwin.domains.twin.models import Twin, TwinSignal


class StudyNotReadyError(Exception):
    """No current roadmap to plan from."""


class SessionNotFoundError(Exception):
    pass


class SessionStateError(Exception):
    pass


def monday_of(day: date) -> date:
    return day - timedelta(days=day.weekday())


def _active_tasks(db: Session, roadmap_id: int) -> list[planner.TaskInput]:
    rows = db.execute(
        select(RoadmapTask, RoadmapPhase.order, RoadmapMilestone.order)
        .join(RoadmapMilestone, RoadmapTask.milestone_id == RoadmapMilestone.id)
        .join(RoadmapPhase, RoadmapMilestone.phase_id == RoadmapPhase.id)
        .where(RoadmapPhase.roadmap_id == roadmap_id)
        .where(RoadmapTask.status.in_(("pending", "in_progress")))
        .order_by(RoadmapPhase.order, RoadmapMilestone.order, RoadmapTask.order)
    ).all()
    return [
        planner.TaskInput(
            id=t.id,
            title=t.title,
            minutes=t.estimated_minutes,
            skill=t.skill_name,
            phase_order=po,
            milestone_order=mo,
            task_order=t.order,
            depends_on=tuple(t.depends_on),
        )
        for t, po, mo in rows
    ]


def _task_lookup(db: Session, roadmap_id: int) -> dict[int, RoadmapTask]:
    rows = db.scalars(
        select(RoadmapTask)
        .join(RoadmapMilestone, RoadmapTask.milestone_id == RoadmapMilestone.id)
        .join(RoadmapPhase, RoadmapMilestone.phase_id == RoadmapPhase.id)
        .where(RoadmapPhase.roadmap_id == roadmap_id)
    ).all()
    return {t.id: t for t in rows}


def _detail(db: Session, plan: StudyPlan, today: date) -> PlanDetail:
    sessions = list(
        db.scalars(
            select(StudySession)
            .where(StudySession.plan_id == plan.id)
            .order_by(StudySession.scheduled_date, StudySession.order)
        )
    )
    lookup = _task_lookup(db, plan.roadmap_id)
    by_day: dict[date, list[SessionItem]] = {}
    missed = 0
    for s in sessions:
        task = lookup.get(s.roadmap_task_id)
        derived = s.status
        if s.status in ("planned", "in_progress") and s.scheduled_date < today:
            derived = "missed"
            missed += 1
        item = SessionItem(
            id=s.id,
            roadmap_task_id=s.roadmap_task_id,
            task_title=task.title if task else "Removed task",
            skill_name=task.skill_name if task else None,
            kind=task.kind if task else "learn",
            scheduled_date=s.scheduled_date,
            minutes_planned=s.minutes_planned,
            minutes_actual=s.minutes_actual,
            order=s.order,
            status=s.status,
            derived_state=derived,
            reason=s.reason,
            overflow=s.overflow,
            rescheduled_from_id=s.rescheduled_from_id,
        )
        by_day.setdefault(s.scheduled_date, []).append(item)
    days: list[PlannedDayDetail] = []
    profile = db.get(Profile, plan.user_id)
    weekday_budget = int((profile.weekday_hours if profile else 0) * 60)
    weekend_budget = int((profile.weekend_hours if profile else 0) * 60)
    for i in range(7):
        day = plan.week_start + timedelta(days=i)
        items = by_day.get(day, [])
        used = sum(s.minutes_planned for s in items if s.status != "rescheduled")
        budget = weekend_budget if day.weekday() >= 5 else weekday_budget
        days.append(
            PlannedDayDetail(
                day=day,
                kind="weekend" if day.weekday() >= 5 else "weekday",
                budget_minutes=budget,
                used_minutes=used,
                sessions=items,
                explanation=(
                    f"{len(items)} session(s), {used} min."
                    if items
                    else "Nothing scheduled — rest or catch-up day."
                ),
            )
        )
    return PlanDetail(
        id=plan.id,
        roadmap_id=plan.roadmap_id,
        week_start=plan.week_start,
        status=plan.status,
        total_minutes=plan.total_minutes,
        explanation=plan.explanation or "",
        days=days,
        deferred=[],
        missed_count=missed,
        created_at=plan.created_at,
    )


def generate_week(
    db: Session, user_id: int, week_start: date | None, today: date
) -> PlanDetail:
    roadmap = db.scalar(
        select(Roadmap).where(Roadmap.user_id == user_id, Roadmap.is_current)
    )
    if roadmap is None:
        raise StudyNotReadyError
    profile = db.get(Profile, user_id)
    weekday_min = int((profile.weekday_hours if profile else 0) * 60)
    weekend_min = int((profile.weekend_hours if profile else 0) * 60)
    start = monday_of(week_start or today)

    tasks = _active_tasks(db, roadmap.id)
    # Carry-over: unfinished sessions planned before this week, task still open.
    open_ids = {t.id for t in tasks}
    carry_rows = list(
        db.scalars(
            select(StudySession)
            .where(StudySession.user_id == user_id)
            .where(StudySession.status.in_(("planned", "in_progress")))
            .where(StudySession.scheduled_date < start)
        )
    )
    carry_ids = [s.roadmap_task_id for s in carry_rows if s.roadmap_task_id in open_ids]
    # Missed work is evidence too: each carried session trails a signal so
    # the Twin records the stall without pretending it lowers proficiency.
    # Bounded by carry-over — one signal per unfinished session per week.
    for s in carry_rows:
        if s.roadmap_task_id in open_ids:
            db.add(
                TwinSignal(
                    user_id=user_id,
                    kind="study_missed",
                    label=f"Missed planned session ({s.minutes_planned} min)",
                    detail={
                        "session_id": s.id,
                        "task_id": s.roadmap_task_id,
                        "scheduled_date": s.scheduled_date.isoformat(),
                    },
                    weight=1,
                )
            )
    db.flush()
    by_id = {t.id: t for t in tasks}
    inputs = [
        planner.TaskInput(
            id=t.id,
            title=t.title,
            minutes=t.minutes,
            skill=t.skill,
            phase_order=t.phase_order,
            milestone_order=t.milestone_order,
            task_order=t.task_order,
            depends_on=t.depends_on,
            carried=True,
        )
        for tid in dict.fromkeys(carry_ids)
        if (t := by_id.get(tid)) is not None
    ] + [t for t in tasks if t.id not in set(carry_ids)]

    days = planner.week_budgets(start, weekday_min, weekend_min)
    # Never schedule the past for the current week: days before today get
    # no budget, so a mid-week first generate never creates instant-missed
    # sessions. Explicit historical weeks keep full budgets (carry-over and
    # missed-derivation rely on them).
    if start == monday_of(today):
        for day in days:
            if day.day < today:
                day.budget_minutes = 0
    result = planner.build_plan(inputs, days)

    for old in db.scalars(
        select(StudyPlan).where(
            StudyPlan.user_id == user_id,
            StudyPlan.week_start == start,
            StudyPlan.status == "active",
        )
    ):
        old.status = "superseded"
    plan = StudyPlan(
        user_id=user_id,
        roadmap_id=roadmap.id,
        week_start=start,
        total_minutes=result.total_minutes,
        explanation=result.explanation,
    )
    db.add(plan)
    db.flush()
    for day in result.days:
        for item in day.items:
            db.add(
                StudySession(
                    user_id=user_id,
                    plan_id=plan.id,
                    roadmap_task_id=item.task_id,
                    scheduled_date=day.day,
                    minutes_planned=item.minutes,
                    order=item.slot,
                    carried=item.carried,
                    overflow=item.overflow,
                    reason=item.reason,
                )
            )
    db.add(
        StudyActivity(
            user_id=user_id,
            kind="plan_generated",
            minutes=result.total_minutes,
            detail={"week_start": start.isoformat(), "deferred": len(result.deferred)},
        )
    )
    db.commit()
    db.refresh(plan)
    detail = _detail(db, plan, today)
    detail.deferred = result.deferred
    return detail


def get_week(db: Session, user_id: int, week_start: date, today: date) -> PlanDetail:
    plan = db.scalar(
        select(StudyPlan).where(
            StudyPlan.user_id == user_id,
            StudyPlan.week_start == monday_of(week_start),
            StudyPlan.status == "active",
        )
    )
    if plan is None:
        raise StudyNotReadyError
    return _detail(db, plan, today)


def get_current(db: Session, user_id: int, today: date) -> PlanDetail:
    start = monday_of(today)
    plan = db.scalar(
        select(StudyPlan).where(
            StudyPlan.user_id == user_id,
            StudyPlan.week_start == start,
            StudyPlan.status == "active",
        )
    )
    if plan is None:
        raise StudyNotReadyError
    return _detail(db, plan, today)


def today_plan(db: Session, user_id: int, today: date) -> dict:
    """Ensure a current week plan exists, then return today's slice.

    Answers “what should I do today” even when the student never opened
    the weekly view: generation is idempotent per week.
    """
    try:
        plan = get_current(db, user_id, today)
    except StudyNotReadyError:
        plan = generate_week(db, user_id, None, today)
    day = next((d for d in plan.days if d.day == today), None)
    sessions = [s for s in (day.sessions if day else []) if s.status != "rescheduled"]
    remaining = [s for s in sessions if s.derived_state in ("planned", "in_progress")]
    return {
        "date": today.isoformat(),
        "week_start": plan.week_start.isoformat(),
        "sessions": [s.model_dump() for s in sessions],
        "remaining_minutes": sum(s.minutes_planned for s in remaining),
        "explanation": day.explanation if day else "No plan covers today.",
    }


def list_plans(db: Session, user_id: int, today: date) -> list[dict]:
    """Plan history for the planning workspace, newest first."""
    rows = list(
        db.scalars(
            select(StudyPlan)
            .where(StudyPlan.user_id == user_id)
            .order_by(desc(StudyPlan.week_start))
            .limit(12)
        )
    )
    out = []
    for plan in rows:
        sessions = list(
            db.scalars(select(StudySession).where(StudySession.plan_id == plan.id))
        )
        done = sum(1 for s in sessions if s.status == "done")
        out.append(
            {
                "id": plan.id,
                "week_start": plan.week_start.isoformat(),
                "status": plan.status,
                "total_minutes": plan.total_minutes,
                "sessions": len(sessions),
                "sessions_done": done,
                "is_current_week": plan.week_start == monday_of(today),
            }
        )
    return out


def _own_session(db: Session, user_id: int, session_id: int) -> StudySession:
    session = db.get(StudySession, session_id)
    if session is None or session.user_id != user_id:
        raise SessionNotFoundError
    return session


def _touch_twin(db: Session, user_id: int) -> None:
    twin = db.get(Twin, user_id)
    if twin is not None:
        twin.updated_at = datetime.now(UTC)


def _nudge_skill(
    db: Session, user_id: int, skill_name: str | None, task_id: int, minutes: int
) -> dict:
    """Trail every completion as evidence; nudge the estimate when the skill
    is tracked. Untracked skills still record the activity — absence of a
    skill row must never erase observed work."""
    skill = None
    if skill_name:
        skill = db.scalar(
            select(Skill).where(
                Skill.user_id == user_id, func.lower(Skill.name) == skill_name.lower()
            )
        )
    before = skill.confidence if skill else None
    if skill is not None:
        cap = skill.required_level if skill.required_level is not None else 100
        # Observed progress only ever raises the estimate, toward the target.
        skill.confidence = max(before, min(cap, before + 2))
    db.add(
        TwinSignal(
            user_id=user_id,
            kind="study_completion",
            label=(
                f"{skill.name} — completed {minutes} min of practice"
                if skill
                else f"Completed {minutes} min ({skill_name or 'untracked skill'})"
            ),
            detail={
                "task_id": task_id,
                "minutes": minutes,
                "before": before,
                "after": skill.confidence if skill else None,
            },
            weight=2,
        )
    )
    _touch_twin(db, user_id)
    if skill is None:
        return {"nudged": False, "reason": f"No '{skill_name}' skill on record."}
    reached = (
        skill.required_level is not None
        and skill.confidence >= skill.required_level > before
    )
    return {
        "nudged": skill.confidence > before,
        "before": before,
        "after": skill.confidence,
        "reached_target": reached,
        "skill": skill.name,
        "required": skill.required_level,
    }


def _maybe_advance_stage(db: Session, user_id: int) -> str | None:
    """Seeded → developing once observed evidence exists.

    Explicit rule: five or more study-completion signals. The stage is a
    coarse, explainable marker — never a precise score.
    """
    twin = db.get(Twin, user_id)
    if twin is None or twin.stage != "seeded":
        return None
    # Sessions run with autoflush off: flush first so this completion counts.
    db.flush()
    observed = (
        db.scalar(
            select(func.count())
            .select_from(TwinSignal)
            .where(
                TwinSignal.user_id == user_id,
                TwinSignal.kind == "study_completion",
            )
        )
        or 0
    )
    if observed < 5:
        return None
    twin.stage = "developing"
    db.add(
        TwinSignal(
            user_id=user_id,
            kind="twin_stage",
            label="Twin advanced to developing — 5 observed sessions",
            detail={"observed_completions": observed},
            weight=3,
        )
    )
    return "developing"


def start_session(db: Session, user_id: int, session_id: int) -> None:
    session = _own_session(db, user_id, session_id)
    if session.status != "planned":
        raise SessionStateError(f"Cannot start a {session.status} session")
    session.status = "in_progress"
    db.add(
        StudyActivity(
            user_id=user_id, session_id=session.id, kind="session_started", detail={}
        )
    )
    db.commit()


def complete_session(
    db: Session, user_id: int, session_id: int, minutes_actual: int | None
) -> PlanDetail:
    session = _own_session(db, user_id, session_id)
    if session.status not in ("planned", "in_progress"):
        raise SessionStateError(f"Cannot complete a {session.status} session")
    task = db.get(RoadmapTask, session.roadmap_task_id)
    if task is None:
        raise SessionStateError("Linked roadmap task no longer exists")
    actual = minutes_actual or session.minutes_planned
    session.status = "done"
    session.minutes_actual = actual
    session.completed_at = datetime.now(UTC)
    task.status = "done"
    trail = _nudge_skill(db, user_id, task.skill_name, task.id, actual)
    db.add(
        StudyActivity(
            user_id=user_id,
            session_id=session.id,
            task_id=task.id,
            kind="session_completed",
            minutes=actual,
            detail=trail,
        )
    )
    from digitwin.domains.ai import service as ai_service

    if trail.get("reached_target"):
        ai_service.maybe_add_insight(
            db,
            user_id,
            "mastery",
            f"{trail['skill']} reached its {trail['required']}% target",
            "Observed completions moved the estimate to the roadmap target. Targets rise again when a fresh roadmap asks more of this skill.",
            {"skill": trail["skill"], "target": trail["required"]},
        )
    advanced = _maybe_advance_stage(db, user_id)
    if advanced:
        ai_service.maybe_add_insight(
            db,
            user_id,
            "stage",
            "Your Twin is now developing as evidence accumulates",
            "Five finished sessions gave the Twin observed evidence. Self-assessment still anchors the numbers; activity now steers them.",
            {"stage": advanced},
        )
    streak = consistency(db, user_id, date.today()).streak_days
    if streak in (3, 7, 14, 30):
        ai_service.maybe_add_insight(
            db,
            user_id,
            "streak",
            f"{streak}-day streak",
            "Consecutive days with finished work. Streaks measure rhythm, not volume — a short daily session counts fully.",
            {"streak_days": streak},
        )
    plan = db.get(StudyPlan, session.plan_id)
    assert plan is not None
    db.commit()
    return _detail(db, plan, date.today())


def skip_session(
    db: Session, user_id: int, session_id: int, reason: str | None
) -> PlanDetail:
    session = _own_session(db, user_id, session_id)
    if session.status not in ("planned", "in_progress"):
        raise SessionStateError(f"Cannot skip a {session.status} session")
    task = db.get(RoadmapTask, session.roadmap_task_id)
    session.status = "skipped"
    if task is not None:
        task.status = "skipped"
    db.add(
        StudyActivity(
            user_id=user_id,
            session_id=session.id,
            task_id=task.id if task else None,
            kind="session_skipped",
            detail={"reason": reason or "No reason given."},
        )
    )
    _touch_twin(db, user_id)
    plan = db.get(StudyPlan, session.plan_id)
    assert plan is not None
    db.commit()
    return _detail(db, plan, date.today())


def reschedule_session(
    db: Session, user_id: int, session_id: int, to_date: date, today: date
) -> PlanDetail:
    session = _own_session(db, user_id, session_id)
    if session.status not in ("planned", "in_progress", "missed"):
        raise SessionStateError(f"Cannot reschedule a {session.status} session")
    if not (today <= to_date <= today + timedelta(days=28)):
        raise SessionStateError("New date must be within the next 28 days")
    session.status = "rescheduled"
    moved = StudySession(
        user_id=user_id,
        plan_id=session.plan_id,
        roadmap_task_id=session.roadmap_task_id,
        scheduled_date=to_date,
        minutes_planned=session.minutes_planned,
        order=session.order,
        carried=True,
        rescheduled_from_id=session.id,
        reason=f"Rescheduled from {session.scheduled_date.isoformat()}.",
    )
    db.add(moved)
    db.flush()
    db.add(
        StudyActivity(
            user_id=user_id,
            session_id=moved.id,
            task_id=session.roadmap_task_id,
            kind="session_rescheduled",
            detail={
                "from": session.scheduled_date.isoformat(),
                "to": to_date.isoformat(),
            },
        )
    )
    plan = db.get(StudyPlan, session.plan_id)
    assert plan is not None
    db.commit()
    return _detail(db, plan, today)


def session_detail(
    db: Session, user_id: int, session_id: int, today: date
) -> SessionItem:
    session = _own_session(db, user_id, session_id)
    plan = db.get(StudyPlan, session.plan_id)
    assert plan is not None
    detail = _detail(db, plan, today)
    for day in detail.days:
        for item in day.sessions:
            if item.id == session_id:
                from digitwin.domains.learning import service as learning_service

                item.resources = learning_service.resources_for_task(
                    db, item.skill_name, item.roadmap_task_id
                )
                return item
    raise SessionNotFoundError


def consistency(db: Session, user_id: int, today: date) -> ConsistencyPublic:
    since = today - timedelta(days=14)
    done = db.scalars(
        select(StudyActivity).where(
            StudyActivity.user_id == user_id,
            StudyActivity.kind == "session_completed",
            func.date(StudyActivity.created_at) >= since,
        )
    ).all()
    skipped = db.scalar(
        select(func.count())
        .select_from(StudyActivity)
        .where(
            StudyActivity.user_id == user_id,
            StudyActivity.kind == "session_skipped",
            func.date(StudyActivity.created_at) >= since,
        )
    )
    minutes = sum(a.minutes or 0 for a in done)
    rate = round(len(done) / max(len(done) + (skipped or 0), 1), 2)
    days_with_work = {a.created_at.date() for a in done}
    streak = 0
    cursor = today if today in days_with_work else today - timedelta(days=1)
    while cursor in days_with_work:
        streak += 1
        cursor -= timedelta(days=1)
    if len(done) == 0:
        explanation = (
            "No finished sessions in the last 14 days — the streak starts with one."
        )
    else:
        explanation = (
            f"{len(done)} session(s), {minutes} min in 14 days; "
            f"{int(rate * 100)}% of started work finished. "
            "Consistency counts finished work, not planned hours."
        )
    return ConsistencyPublic(
        streak_days=streak,
        sessions_completed_14d=len(done),
        minutes_14d=minutes,
        completion_rate_14d=rate,
        explanation=explanation,
    )


def resources(skill: str | None) -> list[ResourcePublic]:
    return [
        ResourcePublic(
            title=r.title,
            kind=r.kind,
            minutes=r.minutes,
            skill=r.skill,
            url=r.url,
            note=r.note,
        )
        for r in for_skill(skill)
    ]
