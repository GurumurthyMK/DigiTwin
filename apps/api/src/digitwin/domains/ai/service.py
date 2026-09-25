"""AI application logic: cross-cutting explanations, conversations, insights."""

import logging
from datetime import UTC, date, datetime

from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from digitwin.domains.ai.models import AIConversation, AIInsight, AIMessage
from digitwin.domains.opportunities import service as opp_service
from digitwin.domains.roadmap.models import Roadmap, RoadmapMilestone, RoadmapPhase
from digitwin.domains.skills.models import Skill
from digitwin.domains.study import assist as study_assist
from digitwin.domains.study import service as study_service

logger = logging.getLogger("digitwin")

ACTION_LABELS = {
    "explain_plan": "Explain today",
    "explain_task": "Explain a task",
    "shorten_plan": "Compress the day",
    "explain_progress": "Explain progress",
    "suggest_adjustments": "Suggest adjustments",
    "why_skill": "Why this skill",
    "why_milestone": "Why this milestone",
    "catch_up": "Catch up after missing",
    "opportunity_fit": "How this opportunity fits",
    "focus_now": "What to focus on",
}


class ConversationNotFoundError(Exception):
    pass


class InsightNotFoundError(Exception):
    pass


def _assistant_dict(
    title: str, body: str = "", bullets: list | None = None, **extra
) -> dict:
    return {"title": title, "body": body, "bullets": bullets or [], **extra}


def why_skill(db: Session, user_id: int, skill_name: str) -> dict:
    skill = db.scalar(
        select(Skill).where(
            Skill.user_id == user_id, Skill.name.ilike(skill_name.strip())
        )
    )
    if skill is None:
        return _assistant_dict(
            f"No '{skill_name}' on your record",
            "Add it during setup refresh or pick a tracked skill — I explain from evidence, not guesses.",
        )
    roadmap = db.scalar(
        select(Roadmap).where(Roadmap.user_id == user_id, Roadmap.is_current)
    )
    building: list[str] = []
    if roadmap is not None:
        phases = db.scalars(
            select(RoadmapPhase).where(RoadmapPhase.roadmap_id == roadmap.id)
        ).all()
        building = [
            p.title
            for p in phases
            if skill.name.lower() in {s.lower() for s in (p.focus_skills or [])}
        ]
    target = (
        f" (roadmap target {skill.required_level}%)"
        if skill.required_level is not None
        else ""
    )
    gap_txt = ""
    if skill.required_level is not None and skill.confidence < skill.required_level:
        gap_txt = f" {skill.required_level - skill.confidence} points of gap to close."
    where = (
        f" Your roadmap builds it in: {', '.join(building)}."
        if building
        else " No roadmap phase focuses it yet — generating a fresh roadmap will place it."
    )
    return _assistant_dict(
        f"Why {skill.name} matters",
        f"{skill.name} sits at {skill.confidence}%{target}.{gap_txt}{where}",
        [
            f"Category: {skill.category or 'unassigned'}",
            f"Source: {skill.source.replace('_', ' ')}",
        ],
    )


def why_milestone(db: Session, user_id: int, milestone_id: int) -> dict:
    milestone = db.get(RoadmapMilestone, milestone_id)
    if milestone is None:
        return _assistant_dict(
            "Milestone not found", "It may belong to a superseded roadmap version."
        )
    phase = db.get(RoadmapPhase, milestone.phase_id)
    if phase is None:
        return _assistant_dict("Milestone not found", "Its phase no longer exists.")
    roadmap = db.get(Roadmap, phase.roadmap_id)
    if roadmap is None or roadmap.user_id != user_id:
        return _assistant_dict(
            "Milestone not found", "It does not belong to your current roadmap."
        )
    from digitwin.domains.roadmap.models import RoadmapTask

    tasks = list(
        db.scalars(
            select(RoadmapTask)
            .where(RoadmapTask.milestone_id == milestone.id)
            .order_by(RoadmapTask.order)
        )
    )
    skill_names = sorted({t.skill_name for t in tasks if t.skill_name})
    gaps: list[str] = []
    if skill_names:
        rows = db.scalars(select(Skill).where(Skill.user_id == user_id)).all()
        levels = {s.name.lower(): s for s in rows}
        for name in skill_names:
            s = levels.get(name.lower())
            if s is None:
                gaps.append(f"{name} is not on your record yet")
            elif s.required_level is not None and s.confidence < s.required_level:
                gaps.append(f"{name} at {s.confidence}% vs {s.required_level}% target")
    return _assistant_dict(
        f"Why “{milestone.title}” is here",
        (phase.rationale or f"Part of “{phase.title}”, in dependency order.")
        + (f" It works {', '.join(skill_names)}." if skill_names else ""),
        gaps or ["No open gaps in its skills — this milestone consolidates."],
    )


def focus_now(db: Session, user_id: int, today: date) -> dict:
    """The single next action: today's first remaining session, else the
    next incomplete roadmap task, with the reason it leads."""
    sessions = _today_remaining(db, user_id, today)
    if sessions:
        first, task_title, _skill = sessions[0]
        return _assistant_dict(
            f"Start with “{task_title}” ({first.minutes_planned} min)",
            "It leads today's plan in dependency order — finishing it unlocks what follows and feeds the Twin fresh evidence.",
            [
                f"Then: {len(sessions) - 1} more today"
                if len(sessions) > 1
                else "Then: today is clear"
            ],
        )
    from digitwin.domains.roadmap import service as roadmap_service
    from digitwin.domains.roadmap.service import RoadmapNotFoundError

    try:
        detail = roadmap_service.get_current(db, user_id)
    except RoadmapNotFoundError:
        return _assistant_dict(
            "No focus target yet",
            "Generate a roadmap first — focus needs a trajectory to point at.",
        )
    for phase in detail.phases:
        for milestone in phase.milestones:
            for task in milestone.tasks:
                if task.status in ("pending", "in_progress"):
                    return _assistant_dict(
                        f"Next up: “{task.title}”",
                        f"First unfinished task in {phase.title} → {milestone.title} ({task.estimated_minutes} min). Plan a week to schedule it against your time.",
                        [f"Skill: {task.skill_name or 'general'}"]
                        + (
                            [f"After: {', '.join(task.depends_on_keys)}"]
                            if task.depends_on_keys
                            else []
                        ),
                    )
    return _assistant_dict(
        "Everything is done",
        "Every roadmap task is finished or skipped. Generate a fresh roadmap to set the next trajectory.",
    )


def _today_remaining(db: Session, user_id: int, today: date) -> list:
    from digitwin.domains.study.models import StudySession

    rows = list(
        db.scalars(
            select(StudySession)
            .where(StudySession.user_id == user_id)
            .where(StudySession.scheduled_date == today)
            .where(StudySession.status.in_(("planned", "in_progress")))
            .order_by(StudySession.order)
        )
    )
    from digitwin.domains.roadmap.models import RoadmapTask

    out = []
    for s in rows:
        task = db.get(RoadmapTask, s.roadmap_task_id)
        out.append(
            (s, task.title if task else "task", task.skill_name if task else None)
        )
    return out


def catch_up(db: Session, user_id: int, today: date) -> dict:
    try:
        plan = study_service.get_current(db, user_id, today)
    except study_service.StudyNotReadyError:
        return _assistant_dict(
            "No active plan to catch up on",
            "Generate this week's plan first — missed work only exists against a plan.",
        )
    missed = [s for d in plan.days for s in d.sessions if s.derived_state == "missed"]
    if not missed:
        return _assistant_dict(
            "Nothing missed",
            "Every planned session this week is done, skipped deliberately, or still ahead. Keep the streak.",
        )
    minutes = sum(s.minutes_planned for s in missed)
    return _assistant_dict(
        f"{len(missed)} missed sessions · {minutes} min behind",
        "Missed work never auto-deletes: replanning the week pulls it forward in dependency order, and carried items lead so nothing compounds silently.",
        [
            f"{s.task_title} ({s.minutes_planned} min, was {s.scheduled_date})"
            for s in missed[:5]
        ],
    )


def opportunity_fit(
    db: Session, user_id: int, today: date, opportunity_id: int
) -> dict:
    try:
        matched = opp_service.get_matched(db, user_id, opportunity_id, today)
    except opp_service.OpportunityNotFoundError:
        return _assistant_dict(
            "Opportunity not found", "It may have been removed from the catalog."
        )
    if not matched.eligible:
        return _assistant_dict(
            f"Why {matched.title} does not fit right now",
            matched.ineligible_reason or "It fails an eligibility gate.",
        )
    roadmap_note = ""
    roadmap = db.scalar(
        select(Roadmap).where(Roadmap.user_id == user_id, Roadmap.is_current)
    )
    if roadmap is not None:
        focus: set[str] = set()
        for phase in db.scalars(
            select(RoadmapPhase).where(RoadmapPhase.roadmap_id == roadmap.id)
        ):
            focus.update(s.lower() for s in (phase.focus_skills or []))
        overlap = sorted(
            {r["name"] for r in matched.required_skills if r["name"].lower() in focus}
        )
        if overlap:
            roadmap_note = f" Your roadmap is actively building {', '.join(overlap)} — progress there raises this score."
    return _assistant_dict(
        f"How {matched.title} fits · {matched.relevance}%",
        f"Scored from weighted skill overlap against your Twin.{roadmap_note}",
        [f"Because: {b}" for b in matched.because[:4]]
        + [f"Gap: {g}" for g in matched.gaps[:3]],
    )


def run_action(
    db: Session, user_id: int, action: str, params: dict, today: date
) -> dict:
    """Run one grounded assist action. Unknown actions explain themselves."""
    if action == "explain_plan":
        res = study_assist.explain_plan(db, user_id, today)
        return _assistant_dict(res.title, res.body, res.bullets)
    if action == "explain_task":
        if params.get("task_id") is None:
            return _assistant_dict(
                "Which task?", "Pass task_id so I can explain that specific task."
            )
        res = study_assist.explain_task(db, user_id, int(params["task_id"]))
        return _assistant_dict(res.title, res.body, res.bullets)
    if action == "shorten_plan":
        if params.get("minutes") is None:
            return _assistant_dict(
                "How many minutes?",
                "Tell me today's budget, e.g. 45, and I'll compress the day.",
            )
        res = study_assist.shorten_plan(
            db, user_id, today, int(params["minutes"]), bool(params.get("apply", False))
        )
        return _assistant_dict(
            res.title, res.body, res.bullets, applied=res.applied, changes=res.changes
        )
    if action == "explain_progress":
        res = study_assist.explain_progress(db, user_id, today)
        return _assistant_dict(res.title, res.body, res.bullets)
    if action == "suggest_adjustments":
        res = study_assist.suggest_adjustments(db, user_id, today)
        return _assistant_dict(res.title, res.body, res.bullets)
    if action == "why_skill":
        if not params.get("skill_name"):
            return _assistant_dict(
                "Which skill?", "Name a tracked skill and I'll explain its role."
            )
        return why_skill(db, user_id, str(params["skill_name"]))
    if action == "why_milestone":
        if params.get("milestone_id") is None:
            return _assistant_dict(
                "Which milestone?", "Open a milestone and ask from there."
            )
        return why_milestone(db, user_id, int(params["milestone_id"]))
    if action == "catch_up":
        return catch_up(db, user_id, today)
    if action == "focus_now":
        return focus_now(db, user_id, today)
    if action == "opportunity_fit":
        if params.get("opportunity_id") is None:
            return _assistant_dict(
                "Which opportunity?", "Open an opportunity and ask from there."
            )
        return opportunity_fit(db, user_id, today, int(params["opportunity_id"]))
    return _assistant_dict(
        "I work from your state, not open chat",
        "I can explain today, a task, a skill, a milestone, your progress, an opportunity fit, catch-up, or compress your day.",
    )


# --- Conversations --------------------------------------------------------


def create_conversation(
    db: Session, user_id: int, context: str, ref_id: int | None, title: str
) -> AIConversation:
    row = AIConversation(
        user_id=user_id, context=context, ref_id=ref_id, title=title[:200] or "Session"
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


def get_conversation(
    db: Session, user_id: int, conversation_id: int
) -> tuple[AIConversation, list[AIMessage]]:
    row = db.get(AIConversation, conversation_id)
    if row is None or row.user_id != user_id:
        raise ConversationNotFoundError
    messages = list(
        db.scalars(
            select(AIMessage)
            .where(AIMessage.conversation_id == row.id)
            .order_by(AIMessage.id)
        )
    )
    return row, messages


def list_conversations(db: Session, user_id: int) -> list[AIConversation]:
    return list(
        db.scalars(
            select(AIConversation)
            .where(AIConversation.user_id == user_id)
            .order_by(desc(AIConversation.updated_at))
            .limit(20)
        )
    )


def delete_conversation(db: Session, user_id: int, conversation_id: int) -> None:
    row = db.get(AIConversation, conversation_id)
    if row is None or row.user_id != user_id:
        raise ConversationNotFoundError
    db.delete(row)
    db.commit()


def post_message(
    db: Session,
    user_id: int,
    conversation_id: int,
    action: str,
    params: dict,
    today: date,
) -> dict:
    row = db.get(AIConversation, conversation_id)
    if row is None or row.user_id != user_id:
        raise ConversationNotFoundError
    label = ACTION_LABELS.get(action, action.replace("_", " "))
    db.add(AIMessage(conversation_id=row.id, role="user", title=label))
    db.flush()
    result = run_action(db, user_id, action, params, today)
    body = result.get("body", "")
    try:
        from digitwin.domains.ai.provider import draft_text

        if body:
            polished = draft_text(
                "You restate a DigiTwin assistant answer in the same meaning, "
                'shorter and warmer. Reply with JSON: {"text": "<restated body>"}. '
                "Never add facts, numbers, or promises.",
                f"Title: {result['title']}. Body: {body}",
                max_chars=600,
            )
            if polished:
                body = polished
    except Exception as e:  # noqa: BLE001 — polish must never break answers
        logger.info("ai polish skipped", extra={"reason": str(e)[:120]})
    db.add(
        AIMessage(
            conversation_id=row.id,
            role="assistant",
            title=result["title"],
            body=body,
            bullets=result.get("bullets", []),
            action=action,
        )
    )
    row.updated_at = datetime.now(UTC)
    db.commit()
    return result


# --- Insights -------------------------------------------------------------


def maybe_add_insight(
    db: Session,
    user_id: int,
    kind: str,
    title: str,
    body: str,
    evidence: dict | None = None,
) -> AIInsight | None:
    """Add unless the same undismissed insight already exists (no spam)."""
    existing = db.scalar(
        select(AIInsight).where(
            AIInsight.user_id == user_id,
            AIInsight.kind == kind,
            AIInsight.title == title,
            AIInsight.dismissed.is_(False),
        )
    )
    if existing is not None:
        return None
    narrative = None
    try:
        from digitwin.domains.ai.provider import draft_text

        narrative = draft_text(
            "You phrase one-sentence DigiTwin insights from stated facts. "
            'Reply with JSON: {"text": "<single sentence, plain words>"}.',
            f"Title: {title}. Facts: {body}",
            max_chars=220,
        )
    except Exception:  # noqa: BLE001 — drafting must never break insights
        narrative = None
    row = AIInsight(
        user_id=user_id,
        kind=kind,
        title=title,
        body=body,
        evidence={
            **(evidence or {}),
            **({"narrative": narrative} if narrative else {}),
        },
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


def list_insights(
    db: Session, user_id: int, include_dismissed: bool = False
) -> list[AIInsight]:
    stmt = select(AIInsight).where(AIInsight.user_id == user_id)
    if not include_dismissed:
        stmt = stmt.where(AIInsight.dismissed.is_(False))
    return list(db.scalars(stmt.order_by(desc(AIInsight.id)).limit(20)))


def dismiss_insight(db: Session, user_id: int, insight_id: int) -> None:
    row = db.get(AIInsight, insight_id)
    if row is None or row.user_id != user_id:
        raise InsightNotFoundError
    row.dismissed = True
    db.commit()
