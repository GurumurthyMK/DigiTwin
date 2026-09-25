"""Roadmap proposers: template today, AI tomorrow.

A proposer turns (skills, goal, capacity) into a RoadmapProposal. The
persistence layer only ever sees validated proposals, so swapping in an
AI proposer later cannot bypass business constraints.
"""

from dataclasses import dataclass
from typing import Protocol

from digitwin.domains.roadmap.proposal import (
    MilestoneProposal,
    PhaseProposal,
    RoadmapProposal,
    TaskProposal,
)
from digitwin.domains.roadmap.templates import (
    GenericSkillRef,
    MilestoneTemplate,
    PhaseTemplate,
    RoleTemplate,
    generic_phases,
    match_role,
)


@dataclass(frozen=True)
class ProposerInput:
    skills: tuple[tuple[str, int], ...]  # (name, confidence)
    target_role: str
    timeline_months: int
    weekly_capacity_hours: float


class Proposer(Protocol):
    name: str

    def propose(self, data: ProposerInput) -> RoadmapProposal: ...


def _key(pi: int, mi: int, ti: int) -> str:
    return f"p{pi + 1}-m{mi + 1}-t{ti + 1}"


def _rationale(
    phase: PhaseTemplate,
    gaps: dict[str, int],
    required: dict[str, int],
) -> str:
    """Personalized, evidence-linked reason this phase exists for this student."""
    weak = [s for s in phase.focus_skills if gaps.get(s.lower(), 0) >= 25]
    if weak:
        details = ", ".join(f"{s} (gap {gaps[s.lower()]} pts)" for s in weak)
        return (
            f"Targets your largest gaps in this area: {details}. "
            "Self-assessed levels come from onboarding; observed activity will refine them."
        )
    if phase.focus_skills:
        return (
            f"Your {', '.join(phase.focus_skills)} levels already cover the "
            f"targets ({', '.join(str(required.get(s.lower(), '?')) + '%' for s in phase.focus_skills)}). "
            "Treat this phase as fast-track review, not new learning."
        )
    return "Capstone phase: converts accumulated skill into demonstrable evidence."


def _milestone_rationale(
    milestone: MilestoneTemplate, gaps: dict[str, int], required: dict[str, int]
) -> str:
    skills = sorted({t.skill for t in milestone.tasks})
    weak = [s for s in skills if gaps.get(s.lower(), 0) >= 25]
    if weak:
        details = ", ".join(f"{s} ({gaps[s.lower()]} pts to target)" for s in weak)
        return f"Builds {', '.join(skills)}. Priority here: {details}."
    targets = ", ".join(f"{s} {required.get(s.lower(), '?')}%" for s in skills)
    return f"Consolidates {', '.join(skills)} ({targets} targets) through applied work."


def _phase_proposals(
    phases: tuple[PhaseTemplate, ...],
    gaps: dict[str, int],
    required: dict[str, int],
) -> list[PhaseProposal]:
    out: list[PhaseProposal] = []
    for pi, phase in enumerate(phases):
        milestones: list[MilestoneProposal] = []
        for mi, milestone in enumerate(phase.milestones):
            tasks = [
                TaskProposal(
                    key=_key(pi, mi, ti),
                    title=t.title,
                    kind=t.kind,  # type: ignore[arg-type]
                    skill_name=t.skill,
                    estimated_minutes=t.minutes,
                    depends_on=[_key(pi, mi, ti - 1)] if ti > 0 else [],
                )
                for ti, t in enumerate(milestone.tasks)
            ]
            milestones.append(
                MilestoneProposal(
                    title=milestone.title,
                    description=milestone.description or None,
                    rationale=_milestone_rationale(milestone, gaps, required),
                    tasks=tasks,
                )
            )
        out.append(
            PhaseProposal(
                title=phase.title,
                description=phase.description or None,
                rationale=_rationale(phase, gaps, required),
                focus_skills=list(phase.focus_skills),
                milestones=milestones,
            )
        )
    return out


class TemplateProposer:
    """Deterministic proposer over the curated role knowledge base."""

    name = "template-v1"

    def propose(self, data: ProposerInput) -> RoadmapProposal:
        current = {name.lower(): conf for name, conf in data.skills}
        template: RoleTemplate | None = match_role(data.target_role)
        if template is None:
            phases = generic_phases(
                [GenericSkillRef(name=n, confidence=c) for n, c in data.skills]
            )
            required: dict[str, int] = {}
        else:
            phases = template.phases
            required = {s.name.lower(): s.required for s in template.required_skills}
        gaps = {
            name: max(0, required.get(name, 50) - current.get(name, 0))
            for name in {*required, *current}
        }
        title_role = (
            template.key.replace("_", " ").title() if template else data.target_role
        )
        return RoadmapProposal(
            title=f"{title_role} roadmap · {data.timeline_months} months",
            generator=self.name,
            phases=_phase_proposals(phases, gaps, required),
        )
