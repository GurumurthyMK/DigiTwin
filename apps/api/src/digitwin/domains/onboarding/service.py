"""Onboarding orchestration: write domains, then freeze the initial Twin snapshot.

Re-running onboarding updates state and appends a new snapshot (history is
preserved) instead of overwriting — the Twin must show how it changed.
"""

from datetime import UTC, datetime

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from digitwin.domains.education.models import Education
from digitwin.domains.goals.models import Goal
from digitwin.domains.onboarding.schemas import (
    OnboardingPayload,
    OnboardingResult,
    OnboardingStatus,
)
from digitwin.domains.profile.models import Profile
from digitwin.domains.skills.models import Skill
from digitwin.domains.twin import service as twin_service
from digitwin.domains.twin.models import TwinSignal


def get_status(db: Session, user_id: int) -> OnboardingStatus:
    profile = db.get(Profile, user_id)
    if profile is None or not profile.onboarding_completed:
        return OnboardingStatus(completed=False)
    education = db.get(Education, user_id)
    goal = db.scalar(select(Goal).where(Goal.user_id == user_id, Goal.is_active))
    return OnboardingStatus(
        completed=True,
        profile_completeness=twin_service.profile_completeness(
            profile, education, goal
        ),
    )


def complete(db: Session, user_id: int, payload: OnboardingPayload) -> OnboardingResult:
    # Education upsert.
    education = db.get(Education, user_id)
    edu_data = payload.education.model_dump()
    if education is None:
        education = Education(user_id=user_id, **edu_data)
        db.add(education)
    else:
        for key, value in edu_data.items():
            setattr(education, key, value)

    # Profile upsert (availability + preferences + current state).
    profile = db.get(Profile, user_id)
    profile_data = {
        "interests": payload.current_state.interests,
        "experience_text": payload.current_state.experience_text,
        "projects": payload.current_state.projects,
        "weekday_hours": payload.availability.weekday_hours,
        "weekend_hours": payload.availability.weekend_hours,
        "preferred_windows": payload.availability.preferred_windows,
        "learning_formats": payload.preferences.learning_formats,
        "study_style": payload.preferences.study_style,
        "onboarding_completed": True,
        "completed_at": datetime.now(UTC),
    }
    if profile is None:
        profile = Profile(user_id=user_id, **profile_data)
        db.add(profile)
    else:
        for key, value in profile_data.items():
            setattr(profile, key, value)

    # Goal: retire the previous active goal, if any — goals are history, not edits.
    db.execute(select(Goal).where(Goal.user_id == user_id, Goal.is_active))
    for old in db.scalars(select(Goal).where(Goal.user_id == user_id, Goal.is_active)):
        old.is_active = False
    goal_data = payload.goal.model_dump()
    db.add(Goal(user_id=user_id, is_active=True, **goal_data))

    # Skills: replace the self-assessed set wholesale; each carries provenance.
    db.execute(delete(Skill).where(Skill.user_id == user_id))
    for item in payload.skills:
        db.add(
            Skill(
                user_id=user_id,
                name=item.name.strip(),
                confidence=item.confidence,
                source="self_assessment",
            )
        )

    db.flush()

    # Evidence signals — one per skill, so every Twin belief traces to input.
    db.execute(
        delete(TwinSignal).where(
            TwinSignal.user_id == user_id, TwinSignal.kind == "skill_self_assessment"
        )
    )
    for item in payload.skills:
        db.add(
            TwinSignal(
                user_id=user_id,
                kind="skill_self_assessment",
                label=f"{item.name.strip()} — self-assessed {item.confidence}%",
                detail={"confidence": item.confidence, "source": "onboarding"},
                weight=1,
            )
        )
    db.flush()

    snapshot = twin_service.record_snapshot(db, user_id, reason="onboarding_completed")
    return OnboardingResult(
        twin_stage="seeded", snapshot_id=snapshot.id, snapshot_reason=snapshot.reason
    )
