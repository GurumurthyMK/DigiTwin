"""Initial-Twin heuristics, versioned and explicit.

Everything here is a documented rule — no hidden ML. Each derived value
carries its own explanation so the UI can answer "why does DigiTwin
think this?". Calibrated models arrive in later phases; until then the
builder is labelled ``heuristic-v1`` in every snapshot it produces.

Rules:
- weekly capacity = 5 × weekday hours + 2 × weekend hours.
- skill band from self-assessed confidence: >=70 strong, 40-69
  developing, <40 emerging. Self-assessment caps evidence confidence at
  "medium" until observed activity exists.
- development areas = the three lowest-confidence skills.
- pace verdict compares weekly capacity against a placeholder total
  effort estimate (BASE_EFFORT_HOURS) spread over the goal timeline.
  The constant is intentionally crude and disclosed in the explanation.
"""

from dataclasses import dataclass

BUILDER_VERSION = "heuristic-v1"

#: Placeholder total-effort estimate (hours) for a multi-month career goal.
#: Pending Phase 3 calibration against the skill graph. Disclosed to the
#: student wherever the pace verdict is shown.
BASE_EFFORT_HOURS = 300.0


@dataclass(frozen=True)
class SkillInput:
    name: str
    confidence: int


@dataclass(frozen=True)
class GoalInput:
    target_role: str
    timeline_months: int


@dataclass(frozen=True)
class AvailabilityInput:
    weekday_hours: float
    weekend_hours: float


def weekly_capacity(availability: AvailabilityInput) -> float:
    return round(5 * availability.weekday_hours + 2 * availability.weekend_hours, 1)


def skill_band(confidence: int) -> str:
    if confidence >= 70:
        return "strong"
    if confidence >= 40:
        return "developing"
    return "emerging"


def build_initial_twin(
    skills: list[SkillInput],
    goal: GoalInput,
    availability: AvailabilityInput,
    interests: list[str],
) -> dict:
    capacity = weekly_capacity(availability)

    banded = [
        {"name": s.name, "confidence": s.confidence, "band": skill_band(s.confidence)}
        for s in skills
    ]
    ordered = sorted(banded, key=lambda b: b["confidence"])
    strengths = [b for b in banded if b["band"] == "strong"]
    development_areas = [
        {
            "skill": b["name"],
            "confidence": b["confidence"],
            "reason": (
                f"Self-assessed at {b['confidence']}%, the lowest of your stated skills. "
                f"Early roadmap phases should reinforce {b['name']} before it becomes a blocker."
            ),
        }
        for b in ordered[:3]
    ]

    weeks = max(goal.timeline_months * 4.33, 1)
    required_weekly = round(BASE_EFFORT_HOURS / weeks, 1)
    on_track = capacity >= required_weekly
    pace = {
        "verdict": "on_track" if on_track else "stretched",
        "weekly_capacity_hours": capacity,
        "required_weekly_hours": required_weekly,
        "timeline_months": goal.timeline_months,
        "explanation": (
            f"Your availability gives ~{capacity}h/week. A rough {BASE_EFFORT_HOURS:.0f}h effort "
            f"estimate spread over {goal.timeline_months} months needs ~{required_weekly}h/week, "
            f"so this pace looks {'sustainable' if on_track else 'tight — expect plan compression or a longer timeline'}. "
            f"The {BASE_EFFORT_HOURS:.0f}h figure is a rough initial estimate that roadmaps refine as evidence arrives."
        ),
    }

    interest_note = (
        f"Interests ({', '.join(interests[:4])}) will steer resource and project recommendations."
        if interests
        else "No interests stated yet — recommendations stay generic until you add some."
    )

    return {
        "builder": BUILDER_VERSION,
        "stage": "seeded",
        "stage_explanation": (
            "Built from onboarding self-assessment. Confidence across the Twin is medium at best "
            "until observed learning activity arrives; every belief below links to its evidence."
        ),
        "weekly_capacity_hours": capacity,
        "capacity_explanation": (
            f"5 × {availability.weekday_hours}h weekdays + 2 × {availability.weekend_hours}h weekends. "
            "Update availability any time; the Twin recomputes pace from the same rule."
        ),
        "skills": banded,
        "strengths": [s["name"] for s in strengths],
        "development_areas": development_areas,
        "pace": pace,
        "goal": {
            "target_role": goal.target_role,
            "timeline_months": goal.timeline_months,
        },
        "interests_note": interest_note,
    }
