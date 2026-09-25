"""Curated learning-resource catalog (deterministic, no scraping pipeline).

Each entry maps to a skill so tasks can surface relevant material. URLs
are stable, well-known references. A richer recommendation engine can
replace this catalog later without changing the API contract.
"""

from dataclasses import dataclass


@dataclass(frozen=True)
class Resource:
    title: str
    kind: str  # video | reading | practice | docs
    minutes: int
    skill: str
    url: str
    note: str


CATALOG: tuple[Resource, ...] = (
    Resource(
        "Python decorators, explained",
        "reading",
        20,
        "Python",
        "https://realpython.com/primer-on-python-decorators/",
        "Pairs with the decorators task in Foundations.",
    ),
    Resource(
        "Python practice drills",
        "practice",
        45,
        "Python",
        "https://exercism.org/tracks/python",
        "Mentored exercises, good for fluency.",
    ),
    Resource(
        "Vectors and matrices, visualized",
        "video",
        18,
        "Mathematics",
        "https://www.3blue1brown.com/topics/linear-algebra",
        "Watch before the NumPy practice set.",
    ),
    Resource(
        "Probability essentials",
        "reading",
        30,
        "Statistics",
        "https://www.inferentialthinking.com/chapters/09/randomness",
        "Intuition-first introduction.",
    ),
    Resource(
        "Gradient descent, visualized",
        "video",
        12,
        "Machine Learning",
        "https://www.3blue1brown.com/topics/neural-networks",
        "Start here on gradient descent day.",
    ),
    Resource(
        "ML evaluation playbook",
        "reading",
        25,
        "Machine Learning",
        "https://developers.google.com/machine-learning/crash-course",
        "Crash course with checks for understanding.",
    ),
    Resource(
        "SQL joins, visually",
        "practice",
        40,
        "SQL",
        "https://sqlbolt.com/",
        "Interactive lessons through window functions.",
    ),
    Resource(
        "Neural nets from scratch",
        "video",
        30,
        "Deep Learning",
        "https://www.3blue1brown.com/topics/neural-networks",
        "Builds the mental model before PyTorch.",
    ),
    Resource(
        "APIs with FastAPI",
        "docs",
        30,
        "APIs",
        "https://fastapi.tiangolo.com/tutorial/",
        "Official tutorial, matches the CRUD service task.",
    ),
    Resource(
        "Testing pyramid primer",
        "reading",
        20,
        "Testing",
        "https://martinfowler.com/articles/practical-test-pyramid.html",
        "Scope the test-suite task correctly.",
    ),
    Resource(
        "Visual analysis with Python",
        "practice",
        50,
        "Visualization",
        "https://seaborn.pydata.org/tutorial.html",
        "Dataset-to-dashboard companion.",
    ),
    Resource(
        "Git branching in practice",
        "practice",
        35,
        "Git",
        "https://learngitbranching.js.org/",
        "Interactive branching drills.",
    ),
)


def for_skill(skill: str | None, limit: int = 3) -> list[Resource]:
    if not skill:
        return list(CATALOG[:limit])
    matched = [r for r in CATALOG if r.skill.lower() == skill.lower()]
    rest = [r for r in CATALOG if r.skill.lower() != (skill or "").lower()]
    return (matched + rest)[:limit]
