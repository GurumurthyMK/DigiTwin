"""Seed tutors and classes (idempotent by name/title)."""

from datetime import UTC, datetime, timedelta

TUTORS: tuple[dict, ...] = (
    {
        "name": "Priya Nair",
        "headline": "ML engineer · Python and statistics",
        "bio": "Five years shipping ML systems; loves first-principles teaching.",
        "subjects": ["Machine Learning", "Python", "Statistics"],
        "expertise": ["Machine Learning", "Python"],
        "hourly_rate": 25,
        "rating": 4.9,
        "total_sessions": 132,
        "availability": ["evening", "weekend"],
        "status": "available",
    },
    {
        "name": "Rahul Verma",
        "headline": "Backend engineer · APIs and SQL",
        "bio": "Builds high-throughput services; drills fundamentals hard.",
        "subjects": ["APIs", "SQL", "Python", "System Design"],
        "expertise": ["APIs", "SQL"],
        "hourly_rate": 20,
        "rating": 4.8,
        "total_sessions": 98,
        "availability": ["evening"],
        "status": "available",
    },
    {
        "name": "Sofia D'Souza",
        "headline": "Data analyst · SQL and storytelling",
        "bio": "Turns messy data into decisions; visualization-first.",
        "subjects": ["SQL", "Statistics", "Visualization"],
        "expertise": ["SQL", "Visualization"],
        "hourly_rate": 18,
        "rating": 4.7,
        "total_sessions": 64,
        "availability": ["morning", "weekend"],
        "status": "available",
    },
    {
        "name": "Arjun Mehta",
        "headline": "Deep learning researcher",
        "bio": "Currently on sabbatical — profile kept for unavailable-state handling.",
        "subjects": ["Deep Learning", "Mathematics"],
        "expertise": ["Deep Learning"],
        "hourly_rate": 30,
        "rating": 4.9,
        "total_sessions": 210,
        "availability": [],
        "status": "unavailable",
    },
)


def _at(days: int, hour: int) -> datetime:
    base = datetime.now(UTC).replace(hour=hour, minute=0, second=0, microsecond=0)
    return base + timedelta(days=days)


def class_seeds(tutor_ids: dict[str, int]) -> tuple[dict, ...]:
    return (
        {
            "title": "SQL Gym: 4-week cohort",
            "description": "Weekly live drills from joins to window functions, with homework review.",
            "subject": "SQL",
            "level": "beginner",
            "schedule": {"days": ["Saturday"], "time": "11:00", "duration_minutes": 90},
            "starts_at": _at(6, 11),
            "ends_at": _at(27, 12),
            "capacity": 30,
            "status": "open",
            "tutor_id": tutor_ids.get("Rahul Verma"),
        },
        {
            "title": "ML Paper Reading Club",
            "description": "Weekly guided paper discussions; implement one idea per month.",
            "subject": "Machine Learning",
            "level": "intermediate",
            "schedule": {
                "days": ["Wednesday"],
                "time": "19:00",
                "duration_minutes": 60,
            },
            "starts_at": _at(4, 19),
            "ends_at": _at(60, 20),
            "capacity": 2,
            "status": "open",
            "tutor_id": tutor_ids.get("Priya Nair"),
        },
        {
            "title": "Cancelled: Weekend Deep Learning",
            "description": "Kept to exercise cancelled-class handling.",
            "subject": "Deep Learning",
            "level": "advanced",
            "schedule": {"days": ["Sunday"], "time": "10:00", "duration_minutes": 120},
            "starts_at": _at(8, 10),
            "ends_at": _at(36, 12),
            "capacity": 20,
            "status": "cancelled",
            "tutor_id": None,
        },
    )
