"""Twin application logic. All Twin math flows through builder.py — never the UI."""

from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from digitwin.domains.education.models import Education
from digitwin.domains.education.schemas import EducationPublic
from digitwin.domains.goals.models import Goal
from digitwin.domains.goals.schemas import GoalPublic
from digitwin.domains.profile.models import Profile
from digitwin.domains.profile.schemas import ProfilePublic
from digitwin.domains.skills.models import Skill
from digitwin.domains.twin import builder
from digitwin.domains.twin.models import Twin, TwinSignal, TwinSnapshot
from digitwin.domains.twin.schemas import (
    SkillWithEvidence,
    SnapshotPublic,
    TwinAggregate,
    TwinPublic,
)

COMPLETENESS_FIELDS = (
    "interests",
    "experience_text",
    "projects",
    "preferred_windows",
    "learning_formats",
    "study_style",
)


def profile_completeness(
    profile: Profile | None, education: Education | None, goal: Goal | None
) -> float:
    if profile is None:
        return 0.0
    filled = sum(1 for f in COMPLETENESS_FIELDS if getattr(profile, f))
    total = len(COMPLETENESS_FIELDS) + 2  # + education + goal
    if education is not None:
        filled += 1
    if goal is not None:
        filled += 1
    return round(filled / total, 2)


def _skill_evidence(skill: Skill) -> SkillWithEvidence:
    return SkillWithEvidence(
        id=skill.id,
        name=skill.name,
        confidence=skill.confidence,
        band=builder.skill_band(skill.confidence),
        evidence_confidence="medium",
        evidence=[
            f"Self-assessed at {skill.confidence}% during onboarding.",
            "No observed learning activity yet — confidence stays medium until sessions complete.",
        ],
    )


def record_snapshot(
    db: Session, user_id: int, reason: str, extra: dict | None = None
) -> TwinSnapshot:
    """Recompute the Twin from current domain state and freeze a snapshot."""
    profile = db.get(Profile, user_id)
    goal = db.scalar(
        select(Goal)
        .where(Goal.user_id == user_id, Goal.is_active)
        .order_by(desc(Goal.id))
    )
    skills = list(
        db.scalars(select(Skill).where(Skill.user_id == user_id).order_by(Skill.id))
    )

    derived = builder.build_initial_twin(
        skills=[
            builder.SkillInput(name=s.name, confidence=s.confidence) for s in skills
        ],
        goal=builder.GoalInput(
            target_role=goal.target_role if goal else "Undecided",
            timeline_months=goal.timeline_months if goal else 12,
        ),
        availability=builder.AvailabilityInput(
            weekday_hours=profile.weekday_hours if profile else 0,
            weekend_hours=profile.weekend_hours if profile else 0,
        ),
        interests=list(profile.interests) if profile and profile.interests else [],
    )

    twin = db.get(Twin, user_id)
    if twin is None:
        twin = Twin(user_id=user_id, stage="seeded")
        db.add(twin)
    else:
        twin.stage = "seeded"
    db.flush()

    snapshot = TwinSnapshot(
        user_id=user_id, reason=reason, derived={**derived, **(extra or {})}
    )
    db.add(snapshot)
    db.commit()
    db.refresh(snapshot)
    return snapshot


def get_aggregate(db: Session, user_id: int) -> TwinAggregate | None:
    twin = db.get(Twin, user_id)
    if twin is None:
        return None
    profile = db.get(Profile, user_id)
    education = db.get(Education, user_id)
    goal = db.scalar(
        select(Goal)
        .where(Goal.user_id == user_id, Goal.is_active)
        .order_by(desc(Goal.id))
    )
    skills = list(
        db.scalars(select(Skill).where(Skill.user_id == user_id).order_by(Skill.id))
    )
    snapshot = db.scalar(
        select(TwinSnapshot)
        .where(TwinSnapshot.user_id == user_id)
        .order_by(desc(TwinSnapshot.id))
    )
    if snapshot is None:
        return None
    derived: dict = snapshot.derived
    return TwinAggregate(
        twin=TwinPublic(
            stage=twin.stage,
            weekly_capacity_hours=derived["weekly_capacity_hours"],
            pace=derived["pace"],
            strengths=derived["strengths"],
            development_areas=derived["development_areas"],
            stage_explanation=derived["stage_explanation"],
            capacity_explanation=derived["capacity_explanation"],
            interests_note=derived["interests_note"],
            builder=derived["builder"],
            created_at=twin.created_at,
            updated_at=twin.updated_at,
            latest_snapshot=SnapshotPublic.model_validate(snapshot),
        ),
        education=EducationPublic.model_validate(education) if education else None,
        goal=GoalPublic.model_validate(goal) if goal else None,
        profile=ProfilePublic.model_validate(profile) if profile else None,
        skills=[_skill_evidence(s) for s in skills],
        profile_completeness=profile_completeness(profile, education, goal),
    )


def list_snapshots(db: Session, user_id: int) -> list[SnapshotPublic]:
    rows = db.scalars(
        select(TwinSnapshot)
        .where(TwinSnapshot.user_id == user_id)
        .order_by(desc(TwinSnapshot.id))
    )
    return [SnapshotPublic.model_validate(r) for r in rows]


class SnapshotNotFoundError(Exception):
    pass


def get_snapshot(db: Session, user_id: int, snapshot_id: int) -> dict:
    row = db.get(TwinSnapshot, snapshot_id)
    if row is None or row.user_id != user_id:
        raise SnapshotNotFoundError
    return {
        "id": row.id,
        "reason": row.reason,
        "derived": row.derived,
        "created_at": row.created_at,
    }


def list_signals(db: Session, user_id: int, limit: int = 50) -> list[dict]:
    rows = list(
        db.scalars(
            select(TwinSignal)
            .where(TwinSignal.user_id == user_id)
            .order_by(desc(TwinSignal.id))
            .limit(limit)
        )
    )
    return [
        {
            "id": r.id,
            "kind": r.kind,
            "label": r.label,
            "detail": r.detail,
            "weight": r.weight,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]
