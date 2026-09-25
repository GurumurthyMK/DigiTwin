"""Read surfaces for the smaller domains (writes flow through onboarding)."""

from fastapi import APIRouter, Depends
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from digitwin.core.deps import get_current_user, get_db
from digitwin.domains.education.models import Education
from digitwin.domains.education.schemas import EducationPublic
from digitwin.domains.goals.models import Goal
from digitwin.domains.goals.schemas import GoalPublic
from digitwin.domains.identity.models import User
from digitwin.domains.skills.models import Skill
from digitwin.domains.skills.schemas import SkillPublic
from digitwin.domains.skills.serialize import serialize_skill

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


skills_router = APIRouter(prefix="/skills", tags=["skills"])


@skills_router.get("", response_model=list[SkillPublic])
def list_skills(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.scalars(select(Skill).where(Skill.user_id == user.id).order_by(Skill.id))
    return [serialize_skill(r) for r in rows]
