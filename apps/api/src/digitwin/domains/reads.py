"""Read surfaces for the smaller domains (writes flow through onboarding)."""

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from digitwin.core.deps import get_current_user, get_db
from digitwin.domains.education.models import Education
from digitwin.domains.education.schemas import EducationPublic
from digitwin.domains.goals import service as goals_service
from digitwin.domains.goals.models import Goal
from digitwin.domains.goals.schemas import GoalPublic
from digitwin.domains.identity.models import User
from digitwin.domains.skills.models import Skill
from digitwin.domains.skills.schemas import SkillPublic
from digitwin.domains.skills.serialize import serialize_skill
from digitwin.domains.twin.models import Twin, TwinSignal

education_router = APIRouter(prefix="/education", tags=["education"])


@education_router.get("", response_model=EducationPublic | None)
def read_education(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    row = db.get(Education, user.id)
    return EducationPublic.model_validate(row) if row else None


goals_router = APIRouter(prefix="/goals", tags=["goals"])


@goals_router.get("/current", response_model=GoalPublic | None)
def read_current_goal(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    row = db.scalar(
        select(Goal)
        .where(Goal.user_id == user.id, Goal.is_active)
        .order_by(desc(Goal.id))
    )
    return GoalPublic.model_validate(row) if row else None


@goals_router.get("/current/milestones")
def read_goal_milestones(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    milestones = goals_service.list_milestones(db, user.id)
    if milestones is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="No active goal."
        )
    return milestones


skills_router = APIRouter(prefix="/skills", tags=["skills"])


@skills_router.get("", response_model=list[SkillPublic])
def list_skills(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.scalars(select(Skill).where(Skill.user_id == user.id).order_by(Skill.id))
    return [serialize_skill(r) for r in rows]


class SelfAssessRequest(BaseModel):
    confidence: int = Field(ge=0, le=100)


@skills_router.patch("/{skill_id}", response_model=SkillPublic)
def reassess_skill(
    skill_id: int,
    payload: SelfAssessRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update a self-assessed level. Trails a signal — reassessment is
    evidence, and the Twin must show it changed its mind on record."""
    from datetime import UTC, datetime

    skill = db.get(Skill, skill_id)
    if skill is None or skill.user_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Skill not found"
        )
    before = skill.confidence
    skill.confidence = payload.confidence
    db.add(
        TwinSignal(
            user_id=user.id,
            kind="self_assessment_update",
            label=f"{skill.name} — reassessed {before}% → {payload.confidence}%",
            detail={
                "before": before,
                "after": payload.confidence,
                "source": "self_assessment",
            },
            weight=1,
        )
    )
    twin = db.get(Twin, user.id)
    if twin is not None:
        from datetime import UTC, datetime

        twin.updated_at = datetime.now(UTC)
    db.commit()
    db.refresh(skill)
    return serialize_skill(skill)
