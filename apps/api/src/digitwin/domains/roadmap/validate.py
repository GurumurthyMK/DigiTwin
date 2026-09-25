"""Proposal validation — the gate every proposer (template or AI) passes.

Business constraints live here, not in prompts:
- structural bounds (counts, effort ceilings)
- dependency references resolve, appear earlier in document order, and
  form an acyclic graph (Kahn's algorithm)
"""

from digitwin.domains.roadmap.proposal import (
    MAX_PHASE_HOURS,
    MAX_ROADMAP_HOURS,
    RoadmapProposal,
)


def validate_proposal(proposal: RoadmapProposal) -> list[str]:
    errors: list[str] = []
    seen_keys: set[str] = set()
    order: list[str] = []
    total_minutes = 0

    for pi, phase in enumerate(proposal.phases):
        phase_minutes = 0
        for mi, milestone in enumerate(phase.milestones):
            for ti, task in enumerate(milestone.tasks):
                where = f"phase {pi + 1} → milestone {mi + 1} → task {ti + 1}"
                if task.key in seen_keys:
                    errors.append(f"{where}: duplicate task key '{task.key}'")
                seen_keys.add(task.key)
                order.append(task.key)
                if task.key in task.depends_on:
                    errors.append(f"{where}: task '{task.key}' depends on itself")
                phase_minutes += task.estimated_minutes
                total_minutes += task.estimated_minutes
        phase_hours = phase_minutes / 60
        if phase_hours > MAX_PHASE_HOURS:
            errors.append(
                f"phase {pi + 1} ('{phase.title}'): {phase_hours:.1f}h exceeds the "
                f"{MAX_PHASE_HOURS:.0f}h phase ceiling"
            )

    # Dependency references: must exist and appear earlier in document order.
    position = {key: i for i, key in enumerate(order)}
    for pi, phase in enumerate(proposal.phases):
        for milestone in phase.milestones:
            for task in milestone.tasks:
                for dep in task.depends_on:
                    if dep not in position:
                        errors.append(f"task '{task.key}': unknown dependency '{dep}'")
                    elif position[dep] >= position[task.key]:
                        errors.append(
                            f"task '{task.key}': dependency '{dep}' must come earlier "
                            "in the roadmap (no forward references)"
                        )

    # Acyclicity (Kahn's algorithm) — belt and braces beyond the order rule.
    if not errors:
        edges: dict[str, list[str]] = {key: [] for key in order}
        indegree: dict[str, int] = {key: 0 for key in order}
        for phase in proposal.phases:
            for milestone in phase.milestones:
                for task in milestone.tasks:
                    for dep in task.depends_on:
                        edges[dep].append(task.key)
                        indegree[task.key] += 1
        queue = [k for k, d in indegree.items() if d == 0]
        visited = 0
        while queue:
            node = queue.pop()
            visited += 1
            for nxt in edges[node]:
                indegree[nxt] -= 1
                if indegree[nxt] == 0:
                    queue.append(nxt)
        if visited != len(order):
            errors.append("dependency graph contains a cycle")

    if total_minutes / 60 > MAX_ROADMAP_HOURS:
        errors.append(
            f"roadmap total {total_minutes / 60:.1f}h exceeds the "
            f"{MAX_ROADMAP_HOURS:.0f}h ceiling"
        )
    return errors


class InvalidProposalError(Exception):
    def __init__(self, errors: list[str]):
        super().__init__("; ".join(errors))
        self.errors = errors
