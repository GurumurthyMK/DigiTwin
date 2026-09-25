"""Opportunity application logic: catalog, matching, saved items."""

from datetime import date

from sqlalchemy import desc, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from digitwin.domains.education.models import Education
from digitwin.domains.goals.models import Goal
from digitwin.domains.opportunities import matching
from digitwin.domains.opportunities.models import Opportunity, SavedOpportunity
from digitwin.domains.opportunities.schemas import MatchedOpportunity
from digitwin.domains.opportunities.seed import CATALOG
from digitwin.domains.profile.models import Profile
from digitwin.domains.skills.models import Skill


class OpportunityNotFoundError(Exception):
    pass


class SavedNotFoundError(Exception):
    pass


OPPORTUNITY_TYPES = ("internship", "job", "competition", "scholarship", "event")


def seed_catalog(db: Session) -> int:
    """Idempotent catalog seed. Returns the number of newly added rows."""
    added = 0
    for entry in CATALOG:
        exists = db.scalar(
            select(Opportunity).where(
                Opportunity.organization == entry["organization"],
                Opportunity.title == entry["title"],
            )
        )
        if exists is None:
            db.add(Opportunity(**entry))
            added += 1
    if added:
        db.commit()
    return added


def _student_profile(db: Session, user_id: int) -> matching.StudentProfile:
    skills = list(db.scalars(select(Skill).where(Skill.user_id == user_id)))
    goal = db.scalar(
        select(Goal)
        .where(Goal.user_id == user_id, Goal.is_active)
        .order_by(desc(Goal.id))
    )
    profile = db.get(Profile, user_id)
    education = db.get(Education, user_id)
    return matching.StudentProfile(
        skills=tuple(
            matching.StudentSkill(name=s.name, confidence=s.confidence) for s in skills
        ),
        target_role=goal.target_role if goal else "",
        interests=tuple(profile.interests) if profile and profile.interests else (),
        year=education.year if education else None,
    )


def _to_input(opp: Opportunity, today: date) -> matching.OpportunityInput:
    return matching.OpportunityInput(
        id=opp.id,
        type=opp.type,
        required_skills=tuple(
            matching.RequiredSkill(
                name=r.get("name", ""),
                weight=int(r.get("weight", 1)),
                minimum=int(r.get("minimum", 0)),
            )
            for r in (opp.required_skills or [])
        ),
        nice_skills=tuple(opp.nice_skills or []),
        min_year=opp.min_year,
        deadline_passed=opp.deadline is not None and opp.deadline < today,
        inactive=opp.status != "active",
    )


def _roadmap_focus(db: Session, user_id: int) -> set[str]:
    """Skills the current roadmap is actively building (lowercased)."""
    from digitwin.domains.roadmap.models import Roadmap, RoadmapPhase

    roadmap = db.scalar(
        select(Roadmap).where(Roadmap.user_id == user_id, Roadmap.is_current)
    )
    if roadmap is None:
        return set()
    focus: set[str] = set()
    for phase in db.scalars(
        select(RoadmapPhase).where(RoadmapPhase.roadmap_id == roadmap.id)
    ):
        focus.update(s.lower() for s in (phase.focus_skills or []))
    return focus


def _saved_map(db: Session, user_id: int) -> dict[int, SavedOpportunity]:
    rows = db.scalars(
        select(SavedOpportunity).where(SavedOpportunity.user_id == user_id)
    ).all()
    return {r.opportunity_id: r for r in rows}


def _serialize(
    opp: Opportunity,
    match: matching.MatchResult,
    saved: SavedOpportunity | None,
    today: date,
) -> MatchedOpportunity:
    expired = opp.deadline is not None and opp.deadline < today
    return MatchedOpportunity(
        id=opp.id,
        title=opp.title,
        type=opp.type,
        organization=opp.organization,
        location=opp.location,
        remote=opp.remote,
        deadline=opp.deadline,
        required_skills=list(opp.required_skills or []),
        nice_skills=list(opp.nice_skills or []),
        min_year=opp.min_year,
        description=opp.description,
        source=opp.source,
        source_url=opp.source_url,
        status=opp.status,
        expired=expired,
        saved=saved is not None,
        saved_status=saved.status if saved else None,
        relevance=match.relevance,
        eligible=match.eligible,
        ineligible_reason=match.ineligible_reason,
        because=match.because,
        gaps=match.gaps,
    )


def list_matched(
    db: Session,
    user_id: int,
    today: date,
    type_filter: str | None = None,
    query: str | None = None,
    include_expired: bool = False,
    include_ineligible: bool = True,
    sort: str = "relevance",
) -> list[MatchedOpportunity]:
    stmt = select(Opportunity).order_by(
        Opportunity.deadline.is_(None), Opportunity.deadline
    )
    if type_filter is not None:
        stmt = stmt.where(Opportunity.type == type_filter)
    if query:
        like = f"%{query.lower()}%"
        stmt = stmt.where(
            (Opportunity.title.ilike(like))
            | (Opportunity.organization.ilike(like))
            | (Opportunity.description.ilike(like))
        )
    rows = list(db.scalars(stmt))
    student = _student_profile(db, user_id)
    saved = _saved_map(db, user_id)
    focus = _roadmap_focus(db, user_id)
    out: list[MatchedOpportunity] = []
    for opp in rows:
        expired = opp.deadline is not None and opp.deadline < today
        if expired and not include_expired:
            continue
        result = matching.match(_to_input(opp, today), student)
        if not result.eligible and not include_ineligible:
            continue
        if result.eligible and focus:
            building = sorted(
                {
                    r.get("name", "")
                    for r in (opp.required_skills or [])
                    if r.get("name", "").lower() in focus
                }
            )
            if building:
                result.because.append(
                    f"Your roadmap is building: {', '.join(building)}"
                )
        out.append(_serialize(opp, result, saved.get(opp.id), today))
    if sort == "deadline":
        out.sort(
            key=lambda m: (m.deadline is None, m.deadline or date.max, not m.eligible)
        )
    else:
        out.sort(key=lambda m: (not m.eligible, -m.relevance))
    return out


def get_matched(
    db: Session, user_id: int, opportunity_id: int, today: date
) -> MatchedOpportunity:
    opp = db.get(Opportunity, opportunity_id)
    if opp is None:
        raise OpportunityNotFoundError
    student = _student_profile(db, user_id)
    saved = _saved_map(db, user_id).get(opp.id)
    result = matching.match(_to_input(opp, today), student)
    focus = _roadmap_focus(db, user_id)
    if result.eligible and focus:
        building = sorted(
            {
                r.get("name", "")
                for r in (opp.required_skills or [])
                if r.get("name", "").lower() in focus
            }
        )
        if building:
            result.because.append(f"Your roadmap is building: {', '.join(building)}")
    return _serialize(opp, result, saved, today)


def save(db: Session, user_id: int, opportunity_id: int) -> None:
    opp = db.get(Opportunity, opportunity_id)
    if opp is None:
        raise OpportunityNotFoundError
    db.add(SavedOpportunity(user_id=user_id, opportunity_id=opportunity_id))
    try:
        db.commit()
    except IntegrityError:
        db.rollback()  # already saved — idempotent success


def unsave(db: Session, user_id: int, opportunity_id: int) -> None:
    row = db.scalar(
        select(SavedOpportunity).where(
            SavedOpportunity.user_id == user_id,
            SavedOpportunity.opportunity_id == opportunity_id,
        )
    )
    if row is None:
        raise SavedNotFoundError
    db.delete(row)
    db.commit()


def set_saved_status(
    db: Session, user_id: int, opportunity_id: int, status: str
) -> None:
    row = db.scalar(
        select(SavedOpportunity).where(
            SavedOpportunity.user_id == user_id,
            SavedOpportunity.opportunity_id == opportunity_id,
        )
    )
    if row is None:
        raise SavedNotFoundError
    row.status = status
    db.commit()


def list_saved(db: Session, user_id: int, today: date) -> list[MatchedOpportunity]:
    student = _student_profile(db, user_id)
    rows = list(
        db.scalars(
            select(SavedOpportunity)
            .where(SavedOpportunity.user_id == user_id)
            .order_by(desc(SavedOpportunity.id))
        )
    )
    out: list[MatchedOpportunity] = []
    for saved in rows:
        opp = db.get(Opportunity, saved.opportunity_id)
        if opp is None:
            continue
        out.append(
            _serialize(
                opp, matching.match(_to_input(opp, today), student), saved, today
            )
        )
    return out
