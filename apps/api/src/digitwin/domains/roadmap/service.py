"""Roadmap application logic: generation, progress, updates, adaptation.

Progress is derived, never stored: task minutes marked done over total
minutes (skipped tasks leave both numerator and denominator). Phase and
milestone statuses roll up from their tasks on every read and after
every task update.
"""

from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from digitwin.domains.goals.models import Goal
from digitwin.domains.notifications.service import notify as send_notification
from digitwin.domains.profile.models import Profile
from digitwin.domains.roadmap.models import (
    Roadmap,
    RoadmapMilestone,
    RoadmapPhase,
    RoadmapTask,
)
from digitwin.domains.roadmap.proposal import RoadmapProposal
from digitwin.domains.roadmap.proposer import ProposerInput, TemplateProposer
from digitwin.domains.roadmap.schemas import (
    AdaptationRecommendation,
    MilestoneDetail,
    PhaseDetail,
    RoadmapDetail,
    RoadmapSummary,
    TaskDetail,
)
from digitwin.domains.roadmap.templates import match_role
from digitwin.domains.roadmap.validate import InvalidProposalError, validate_proposal
from digitwin.domains.skills.models import Skill
from digitwin.domains.twin import service as twin_service

TASK_STATUSES = ("pending", "in_progress", "done", "skipped")


class RoadmapNotFoundError(Exception):
    pass


class TaskNotFoundError(Exception):
    pass


class TwinNotReadyError(Exception):
    pass


def _task_progress(tasks: list[RoadmapTask]) -> tuple[float, int, int]:
    total = sum(t.estimated_minutes for t in tasks if t.status != "skipped")
    done = sum(t.estimated_minutes for t in tasks if t.status == "done")
    pct = round(done / total * 100, 1) if total else 0.0
    return pct, done, total


def _rollup(tasks: list[RoadmapTask]) -> str:
    # "pending" means available/not started. Nothing in the roadmap is
    # actually locked: later phases are ordered guidance, not a gate, and
    # every task checkbox is actionable.
    if not tasks:
        return "pending"
    if all(t.status == "done" for t in tasks):
        return "done"
    if any(t.status in ("done", "in_progress") for t in tasks):
        return "active"
    return "pending"


def _detail(roadmap: Roadmap, db: Session) -> RoadmapDetail:
    # Tree is eager-loaded via selectin relationships: walking attributes
    # below issues no per-level queries (see test_roadmap query-count test).
    phases = sorted(roadmap.phases, key=lambda p: p.order)
    phase_details: list[PhaseDetail] = []
    all_tasks: list[RoadmapTask] = []
    id_to_key: dict[int, str] = {}
    for phase in phases:
        milestones = sorted(phase.milestones, key=lambda m: m.order)
        milestone_details: list[MilestoneDetail] = []
        phase_tasks: list[RoadmapTask] = []
        for milestone in milestones:
            tasks = sorted(milestone.tasks, key=lambda t: t.order)
            phase_tasks.extend(tasks)
            pct, done_min, total_min = _task_progress(tasks)
            milestone_details.append(
                MilestoneDetail(
                    id=milestone.id,
                    order=milestone.order,
                    title=milestone.title,
                    description=milestone.description,
                    rationale=milestone.rationale,
                    status=_rollup(tasks),
                    estimated_hours=round(total_min / 60, 1),
                    progress=pct,
                    tasks=[
                        TaskDetail(
                            id=t.id,
                            order=t.order,
                            title=t.title,
                            description=t.description,
                            kind=t.kind,
                            skill_name=t.skill_name,
                            estimated_minutes=t.estimated_minutes,
                            depends_on=list(t.depends_on),
                            depends_on_keys=[
                                id_to_key.get(d, f"task-{d}") for d in t.depends_on
                            ],
                            status=t.status,
                        )
                        for t in tasks
                    ],
                )
            )
        for t in phase_tasks:
            id_to_key[t.id] = f"phase-{phase.order}-task-{t.order}"
        all_tasks.extend(phase_tasks)
        pct, _, total_min = _task_progress(phase_tasks)
        phase_details.append(
            PhaseDetail(
                id=phase.id,
                order=phase.order,
                title=phase.title,
                description=phase.description,
                rationale=phase.rationale,
                focus_skills=list(phase.focus_skills),
                status=_rollup(phase_tasks),
                estimated_hours=round(total_min / 60, 1),
                progress=pct,
                milestones=milestone_details,
            )
        )
    pct, done_min, total_min = _task_progress(all_tasks)
    return RoadmapDetail(
        id=roadmap.id,
        title=roadmap.title,
        generator=roadmap.generator,
        version=roadmap.version,
        is_current=roadmap.is_current,
        status=roadmap.status,
        progress=pct,
        done_minutes=done_min,
        total_minutes=total_min,
        estimated_hours=round(total_min / 60, 1),
        phases=phase_details,
        created_at=roadmap.created_at,
        change_note=roadmap.change_note,
    )


def persist_proposal(
    db: Session, user_id: int, goal_id: int | None, proposal: RoadmapProposal
) -> Roadmap:
    errors = validate_proposal(proposal)
    if errors:
        raise InvalidProposalError(errors)
    latest = db.scalar(
        select(Roadmap)
        .where(Roadmap.user_id == user_id)
        .order_by(desc(Roadmap.version))
    )
    version = (latest.version + 1) if latest else 1
    for old in db.scalars(
        select(Roadmap).where(Roadmap.user_id == user_id, Roadmap.is_current)
    ):
        old.is_current = False
    roadmap = Roadmap(
        user_id=user_id,
        goal_id=goal_id,
        title=proposal.title,
        generator=proposal.generator,
        version=version,
        is_current=True,
    )
    db.add(roadmap)
    db.flush()
    key_to_id: dict[str, int] = {}
    pending_deps: list[tuple[int, list[str]]] = []
    for pi, phase in enumerate(proposal.phases):
        phase_row = RoadmapPhase(
            roadmap_id=roadmap.id,
            order=pi + 1,
            title=phase.title,
            description=phase.description,
            rationale=phase.rationale,
            focus_skills=phase.focus_skills,
            estimated_hours=round(
                sum(t.estimated_minutes for m in phase.milestones for t in m.tasks)
                / 60,
                1,
            ),
        )
        db.add(phase_row)
        db.flush()
        for mi, milestone in enumerate(phase.milestones):
            ms_row = RoadmapMilestone(
                phase_id=phase_row.id,
                order=mi + 1,
                title=milestone.title,
                description=milestone.description,
                rationale=milestone.rationale,
                estimated_hours=round(
                    sum(t.estimated_minutes for t in milestone.tasks) / 60, 1
                ),
            )
            db.add(ms_row)
            db.flush()
            for ti, task in enumerate(milestone.tasks):
                task_row = RoadmapTask(
                    milestone_id=ms_row.id,
                    order=ti + 1,
                    title=task.title,
                    description=task.description,
                    kind=task.kind,
                    skill_name=task.skill_name,
                    estimated_minutes=task.estimated_minutes,
                    depends_on=[],
                )
                db.add(task_row)
                db.flush()
                key_to_id[task.key] = task_row.id
                pending_deps.append((task_row.id, task.depends_on))
    for task_id, dep_keys in pending_deps:
        task_row = db.get(RoadmapTask, task_id)
        assert task_row is not None
        task_row.depends_on = [key_to_id[k] for k in dep_keys]
    db.commit()
    db.refresh(roadmap)
    return roadmap


def generate(db: Session, user_id: int) -> RoadmapDetail:
    profile = db.get(Profile, user_id)
    goal = db.scalar(
        select(Goal)
        .where(Goal.user_id == user_id, Goal.is_active)
        .order_by(desc(Goal.id))
    )
    skills = list(db.scalars(select(Skill).where(Skill.user_id == user_id)))
    if profile is None or not profile.onboarding_completed or goal is None:
        raise TwinNotReadyError
    capacity = round(5 * profile.weekday_hours + 2 * profile.weekend_hours, 1)
    proposal = TemplateProposer().propose(
        ProposerInput(
            skills=tuple((s.name, s.confidence) for s in skills),
            target_role=goal.target_role,
            timeline_months=goal.timeline_months,
            weekly_capacity_hours=capacity,
        )
    )
    roadmap = persist_proposal(db, user_id, goal.id, proposal)
    roadmap.change_note = (
        f"Generated from your {goal.target_role} goal, "
        f"{len(skills)} assessed skills and ~{capacity}h/week capacity."
    )

    # Stamp required levels + categories back onto the student's skills so
    # gaps stay visible everywhere (profile, twin evidence, future phases).
    template = match_role(goal.target_role)
    if template is not None:
        targets = {s.name.lower(): s for s in template.required_skills}
        for skill in skills:
            target = targets.get(skill.name.lower())
            if target is not None:
                skill.category = target.category
                skill.required_level = target.required
        db.commit()

    # Goal milestones mirror the fresh phases; goal progress can never
    # disagree with the roadmap it mirrors.
    from digitwin.domains.goals import service as goals_service

    goals_service.sync_goal_milestones(db, user_id, goal.id, roadmap.id)
    db.commit()

    snapshot = twin_service.record_snapshot(
        db, user_id, reason="roadmap_generated", extra={"roadmap_id": roadmap.id}
    )
    send_notification(
        db,
        user_id,
        "roadmap",
        f"Roadmap v{roadmap.version} ready",
        f"{roadmap.title} — open it to see phases, effort and reasoning.",
        link="/roadmap",
        dedupe_key=f"roadmap-generated:{snapshot.id}",
    )
    from digitwin.domains.ai import service as ai_service

    detail = _detail(roadmap, db)
    ai_service.maybe_add_insight(
        db,
        user_id,
        "pace",
        f"Roadmap needs ~{detail.estimated_hours}h over {goal.timeline_months} months",
        "Pace was computed from your availability against an initial effort estimate — study plans record what actually happens.",
        {"roadmap_id": roadmap.id, "timeline_months": goal.timeline_months},
    )
    return detail


def get_current(db: Session, user_id: int) -> RoadmapDetail:
    roadmap = db.scalar(
        select(Roadmap).where(Roadmap.user_id == user_id, Roadmap.is_current)
    )
    if roadmap is None:
        raise RoadmapNotFoundError
    return _detail(roadmap, db)


def list_roadmaps(db: Session, user_id: int) -> list[RoadmapSummary]:
    rows = list(
        db.scalars(
            select(Roadmap)
            .where(Roadmap.user_id == user_id)
            .order_by(desc(Roadmap.version))
        )
    )
    summaries: list[RoadmapSummary] = []
    for row in rows:
        detail = _detail(row, db)
        summaries.append(
            RoadmapSummary(
                id=row.id,
                title=row.title,
                generator=row.generator,
                version=row.version,
                is_current=row.is_current,
                status=row.status,
                progress=detail.progress,
                estimated_hours=detail.estimated_hours,
                created_at=row.created_at,
                change_note=row.change_note,
            )
        )
    return summaries


def update_task(db: Session, user_id: int, task_id: int, status: str) -> RoadmapDetail:
    if status not in TASK_STATUSES:
        raise ValueError(f"status must be one of {TASK_STATUSES}")
    task = db.get(RoadmapTask, task_id)
    if task is None:
        raise TaskNotFoundError
    milestone = db.get(RoadmapMilestone, task.milestone_id)
    assert milestone is not None
    phase = db.get(RoadmapPhase, milestone.phase_id)
    assert phase is not None
    roadmap = db.get(Roadmap, phase.roadmap_id)
    assert roadmap is not None
    if roadmap.user_id != user_id:
        raise TaskNotFoundError
    task.status = status
    db.commit()
    return _detail(roadmap, db)


def recommend_adaptations(db: Session, user_id: int) -> list[AdaptationRecommendation]:
    """Rule-based adaptation foundation. Rules are explicit and explainable:

    - prerequisite_gap: an emerging skill (confidence < 40) with an assigned
      target that first appears after phase 1 gets a reinforcement proposal.
    - review_attention: 2+ skipped tasks suggest a review conversation.
    - capacity_drift: weekly load above 120% of Twin capacity suggests pacing.
    """
    roadmap = db.scalar(
        select(Roadmap).where(Roadmap.user_id == user_id, Roadmap.is_current)
    )
    if roadmap is None:
        raise RoadmapNotFoundError
    detail = _detail(roadmap, db)
    skills = {
        s.name.lower(): s
        for s in db.scalars(select(Skill).where(Skill.user_id == user_id))
    }
    recs: list[AdaptationRecommendation] = []

    for phase in detail.phases:
        for skill_name in phase.focus_skills:
            skill = skills.get(skill_name.lower())
            if (
                skill is not None
                and skill.required_level is not None
                and skill.confidence < 40
                and phase.order > 1
                and not any(r.id == f"reinforce:{skill.name}" for r in recs)
            ):
                recs.append(
                    AdaptationRecommendation(
                        id=f"reinforce:{skill.name}",
                        type="reinforcement",
                        title=f"Reinforce {skill.name} before phase {phase.order}",
                        reason=(
                            f"{skill.name} is at {skill.confidence}% against a {skill.required_level}% "
                            f"target, but phase {phase.order} ('{phase.title}') assumes it. "
                            "Twin evidence is still onboarding self-assessment — no observed "
                            "activity yet — so a reinforcement milestone is the safe default."
                        ),
                        detail={"skill": skill.name, "phase_id": phase.id},
                    )
                )

    skipped = sum(
        1
        for phase in detail.phases
        for m in phase.milestones
        for t in m.tasks
        if t.status == "skipped"
    )
    if skipped >= 2:
        recs.append(
            AdaptationRecommendation(
                id="review:skipped",
                type="review",
                title=f"{skipped} skipped tasks need a decision",
                reason=(
                    "Skipped work is excluded from progress, which can quietly shrink the "
                    "roadmap's scope. Review whether to reschedule, replace, or drop it "
                    "in the study planner (Phase 4)."
                ),
                detail={"skipped_count": skipped},
            )
        )

    profile = db.get(Profile, user_id)
    if profile is not None and detail.estimated_hours > 0:
        goal = db.scalar(
            select(Goal)
            .where(Goal.user_id == user_id, Goal.is_active)
            .order_by(desc(Goal.id))
        )
        if goal is not None:
            weeks = max(goal.timeline_months * 4.33, 1)
            load = detail.estimated_hours / weeks
            capacity = 5 * profile.weekday_hours + 2 * profile.weekend_hours
            if capacity > 0 and load > capacity * 1.2:
                recs.append(
                    AdaptationRecommendation(
                        id="review:capacity",
                        type="review",
                        title="Roadmap load exceeds weekly capacity",
                        reason=(
                            f"This roadmap needs ~{load:.1f}h/week but Twin capacity is "
                            f"~{capacity:.1f}h/week. Either extend the timeline or trim "
                            "scope before execution starts."
                        ),
                        detail={
                            "weekly_load": round(load, 1),
                            "capacity": round(capacity, 1),
                        },
                    )
                )
    return recs


def apply_adaptations(
    db: Session, user_id: int, recommendation_ids: list[str]
) -> RoadmapDetail:
    roadmap = db.scalar(
        select(Roadmap).where(Roadmap.user_id == user_id, Roadmap.is_current)
    )
    if roadmap is None:
        raise RoadmapNotFoundError
    recs = {r.id: r for r in recommend_adaptations(db, user_id)}
    applied = 0
    for rec_id in recommendation_ids:
        rec = recs.get(rec_id)
        if rec is None or rec.type != "reinforcement":
            continue
        skill_name: str = rec.detail["skill"]
        phase_id: int = rec.detail["phase_id"]
        phase = db.get(RoadmapPhase, phase_id)
        if phase is None or phase.roadmap_id != roadmap.id:
            continue
        existing = db.scalars(
            select(RoadmapMilestone).where(RoadmapMilestone.phase_id == phase.id)
        ).all()
        if any(m.title == f"{skill_name} reinforcement" for m in existing):
            continue  # already applied — adaptations must be idempotent
        order = max([m.order for m in existing], default=0) + 1
        milestone = RoadmapMilestone(
            phase_id=phase.id,
            order=order,
            title=f"{skill_name} reinforcement",
            description=f"Added by adaptation: prerequisite support for {skill_name}.",
            estimated_hours=1.5,
        )
        db.add(milestone)
        db.flush()
        for i, (title, kind, minutes) in enumerate(
            [
                (f"{skill_name}: fundamentals refresher", "learn", 45),
                (f"{skill_name}: guided practice set", "practice", 45),
            ]
        ):
            db.add(
                RoadmapTask(
                    milestone_id=milestone.id,
                    order=i + 1,
                    title=title,
                    kind=kind,
                    skill_name=skill_name,
                    estimated_minutes=minutes,
                )
            )
        phase.estimated_hours = round(phase.estimated_hours + 1.5, 1)
        applied += 1
    if applied:
        roadmap.change_note = (
            f"Adapted: {applied} reinforcement milestone(s) added "
            "for prerequisite gaps found in Twin evidence."
        )
        db.commit()
        # The tree may already be loaded in this session (recommendations
        # walk it); expire so the final read sees the appended milestones.
        db.expire_all()
        snapshot = twin_service.record_snapshot(
            db,
            user_id,
            reason="roadmap_adapted",
            extra={"roadmap_id": roadmap.id, "applied": applied},
        )
        send_notification(
            db,
            user_id,
            "roadmap",
            "Roadmap adapted",
            f"{applied} reinforcement(s) added with reasoning attached.",
            link="/roadmap",
            dedupe_key=f"roadmap-adapted:{snapshot.id}",
        )
    return _detail(roadmap, db)


def timeline(db: Session, user_id: int, today) -> dict:
    """Lay phases across calendar weeks from estimated hours and capacity.

    Pure arithmetic over the current roadmap: each phase consumes
    ceil(hours / weekly_capacity) weeks starting where the previous one
    ends. Done phases collapse to their actual span marker. The result is
    a planning sketch, labelled as such — execution reality comes from
    study plans, not this projection.
    """
    from datetime import timedelta

    detail = get_current(db, user_id)
    profile = db.get(Profile, user_id)
    capacity = 0.0
    if profile is not None:
        capacity = 5 * profile.weekday_hours + 2 * profile.weekend_hours
    assumed = False
    if capacity <= 0:
        capacity = 5.0
        assumed = True
    week0 = today - timedelta(days=today.weekday())
    cursor = 0
    phases = []
    for phase in detail.phases:
        weeks = max(1, int(-(-phase.estimated_hours // capacity)))
        phases.append(
            {
                "id": phase.id,
                "title": phase.title,
                "status": phase.status,
                "progress": phase.progress,
                "estimated_hours": phase.estimated_hours,
                "start_week": (week0 + timedelta(weeks=cursor)).isoformat(),
                "end_week": (week0 + timedelta(weeks=cursor + weeks - 1)).isoformat(),
                "weeks": weeks,
            }
        )
        cursor += weeks
    return {
        "week_start": week0.isoformat(),
        "today": today.isoformat(),
        "weekly_capacity_hours": round(capacity, 1),
        "capacity_assumed": assumed,
        "total_weeks": cursor,
        "phases": phases,
        "note": (
            "Projection from estimates and availability — study plans record what actually happens."
            + (
                " Capacity assumed at 5h/week: set availability for a personal projection."
                if assumed
                else ""
            )
        ),
    }
