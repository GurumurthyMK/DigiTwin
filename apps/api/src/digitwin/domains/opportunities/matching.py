"""Explainable relevance scoring (pure function, fully unit-testable).

Relevance is a weighted skill-overlap ratio, never an opaque AI verdict:

    relevance = matched_weight / total_weight * 100

- Each required skill carries a weight (importance) and a minimum floor.
- A skill counts as *matched* when the student's confidence meets the
  floor; the reason cites the actual confidence number.
- Anything below the floor — or entirely missing — is reported as a gap
  with the points still needed, so the student sees the path, not a wall.
- Goal alignment adds a small, disclosed bonus (+5) when the opportunity
  type fits the target role family (internships/jobs for role goals,
  competitions for builders, etc.). Interest overlap adds +1 per shared
  interest, capped at +3. Both bonuses are listed in the reasons.
- Deadlines and catalog status gate eligibility before any scoring.

Scores are capped at 99: no opportunity is ever a perfect 100, because
fit always depends on evidence the Twin has not observed yet.
"""

from dataclasses import dataclass, field


@dataclass(frozen=True)
class StudentSkill:
    name: str
    confidence: int


@dataclass(frozen=True)
class StudentProfile:
    skills: tuple[StudentSkill, ...] = ()
    target_role: str = ""
    interests: tuple[str, ...] = ()
    year: int | None = None


@dataclass(frozen=True)
class RequiredSkill:
    name: str
    weight: int = 1
    minimum: int = 0


@dataclass(frozen=True)
class OpportunityInput:
    id: int
    type: str
    required_skills: tuple[RequiredSkill, ...] = ()
    nice_skills: tuple[str, ...] = ()
    min_year: int | None = None
    deadline_passed: bool = False
    inactive: bool = False


@dataclass
class MatchResult:
    relevance: int
    eligible: bool
    ineligible_reason: str | None = None
    because: list[str] = field(default_factory=list)
    gaps: list[str] = field(default_factory=list)


_ROLE_FAMILY_BONUS: dict[str, tuple[str, ...]] = {
    "internship": ("engineer", "developer", "analyst", "designer", "scientist"),
    "job": ("engineer", "developer", "analyst", "designer", "scientist"),
    "competition": ("engineer", "developer", "builder", "founder"),
    "scholarship": (),
    "event": (),
}


def match(opportunity: OpportunityInput, student: StudentProfile) -> MatchResult:
    if opportunity.inactive:
        return MatchResult(
            relevance=0,
            eligible=False,
            ineligible_reason="This listing is no longer active.",
        )
    if opportunity.deadline_passed:
        return MatchResult(
            relevance=0, eligible=False, ineligible_reason="The deadline has passed."
        )
    if (
        opportunity.min_year is not None
        and student.year is not None
        and student.year < opportunity.min_year
    ):
        return MatchResult(
            relevance=0,
            eligible=False,
            ineligible_reason=f"Requires year {opportunity.min_year}+ (you are year {student.year}).",
        )

    levels = {s.name.lower(): s.confidence for s in student.skills}
    because: list[str] = []
    gaps: list[str] = []
    matched_weight = 0
    total_weight = 0
    for req in opportunity.required_skills:
        total_weight += req.weight
        level = levels.get(req.name.lower())
        if level is None:
            gaps.append(f"{req.name} — not on record yet ({req.minimum}% expected)")
        elif level >= req.minimum:
            matched_weight += req.weight
            because.append(f"{req.name} at {level}% (needs {req.minimum}%)")
        else:
            gaps.append(
                f"{req.name} at {level}% — {req.minimum - level} pts short of {req.minimum}%"
            )

    base = round(matched_weight / total_weight * 100) if total_weight else 50
    bonus = 0
    role = student.target_role.lower()
    family = _ROLE_FAMILY_BONUS.get(opportunity.type, ())
    if family and any(token in role for token in family):
        bonus += 5
        because.append(f"Fits your {student.target_role} trajectory (+5)")
    shared = {i.lower() for i in student.interests} & {
        n.lower() for n in opportunity.nice_skills
    }
    if shared:
        interest_bonus = min(len(shared), 3)
        bonus += interest_bonus
        because.append(
            f"Overlaps your interests: {', '.join(sorted(shared))} (+{interest_bonus})"
        )

    relevance = min(99, base + bonus)
    if not opportunity.required_skills:
        because.append("Open listing — no required skills stated")
    return MatchResult(relevance=relevance, eligible=True, because=because, gaps=gaps)
