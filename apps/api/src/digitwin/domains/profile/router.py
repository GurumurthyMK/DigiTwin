"""Profile HTTP surface: full aggregate read + partial update."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from digitwin.core.deps import get_current_user, get_db
from digitwin.domains.education.models import Education
from digitwin.domains.education.schemas import EducationPublic
from digitwin.domains.goals.models import Goal
from digitwin.domains.goals.schemas import GoalPublic
from digitwin.domains.identity.models import User
from digitwin.domains.identity.schemas import UserPublic
from digitwin.domains.profile.models import Profile
from digitwin.domains.profile.schemas import ProfilePublic, ProfileUpdate
from digitwin.domains.skills.models import Skill
from digitwin.domains.skills.schemas import SkillPublic

router = APIRouter(prefix="/profile", tags=["profile"])


@router.get("")
def read_profile(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = db.get(Profile, user.id)
    if profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profile not started — complete onboarding first.",
        )
    education = db.get(Education, user.id)
    goal = db.scalar(
        select(Goal)
        .where(Goal.user_id == user.id, Goal.is_active)
        .order_by(desc(Goal.id))
    )
    skills = list(
        db.scalars(select(Skill).where(Skill.user_id == user.id).order_by(Skill.id))
    )
    return {
        "user": UserPublic.model_validate(user),
        "profile": ProfilePublic.model_validate(profile),
        "education": EducationPublic.model_validate(education) if education else None,
        "goal": GoalPublic.model_validate(goal) if goal else None,
        "skills": [SkillPublic.model_validate(s) for s in skills],
    }


@router.patch("", response_model=ProfilePublic)
def update_profile(
    payload: ProfileUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = db.get(Profile, user.id)
    if profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profile not started — complete onboarding first.",
        )
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(profile, key, value)
    db.commit()
    db.refresh(profile)
    return ProfilePublic.model_validate(profile)
