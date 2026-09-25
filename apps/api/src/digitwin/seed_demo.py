"""Seed a demo account for manual UI verification: demo@digitwin.app / digitwin-demo-2026.

Development-only: refuses to run with ENV=production unless --force is
passed explicitly, so demo credentials can never land in prod by habit.
"""

import os
import sys

from digitwin.db.base import Base
from digitwin.db.session import SessionLocal, engine
from digitwin.domains.education.schemas import EducationPayload
from digitwin.domains.goals.schemas import GoalPayload
from digitwin.domains.identity.schemas import LoginRequest, RegisterRequest
from digitwin.domains.identity.service import InvalidCredentialsError, login
from digitwin.domains.identity.service import register as register_user
from digitwin.domains.onboarding import service as onboarding_service
from digitwin.domains.onboarding.schemas import (
    AvailabilityPayload,
    CurrentStatePayload,
    OnboardingPayload,
    PreferencesPayload,
)
from digitwin.domains.skills.schemas import SkillPayload

EMAIL = "demo@digitwin.app"
PASSWORD = "digitwin-demo-2026"


def main() -> None:
    if os.getenv("ENV", "development") == "production" and "--force" not in sys.argv:
        raise SystemExit(
            "Refusing to seed demo credentials in production (pass --force to override)."
        )
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        try:
            login(db, LoginRequest(email=EMAIL, password=PASSWORD))
            print(f"Demo user already exists: {EMAIL}")
            return
        except InvalidCredentialsError:
            pass
        register_user(
            db, RegisterRequest(email=EMAIL, password=PASSWORD, name="Aarav Sharma")
        )
        auth = login(db, LoginRequest(email=EMAIL, password=PASSWORD))
        onboarding_service.complete(
            db,
            auth.user.id,
            OnboardingPayload(
                education=EducationPayload(
                    university="Indian Institute of Technology, Delhi",
                    degree="B.Tech",
                    department="Computer Science",
                    year=2,
                    semester=4,
                    subjects=["Data Structures", "Linear Algebra", "DBMS"],
                ),
                skills=[
                    SkillPayload(name="Python", confidence=72),
                    SkillPayload(name="Mathematics", confidence=54),
                    SkillPayload(name="Machine Learning", confidence=31),
                    SkillPayload(name="SQL", confidence=63),
                ],
                goal=GoalPayload(
                    target_role="AI Engineer",
                    domain="Machine Learning",
                    outcome="Internship-ready portfolio",
                    timeline_months=10,
                ),
                current_state=CurrentStatePayload(
                    interests=["Machine Learning", "Backend", "Open Source"],
                    experience_text="Built a course project REST API with Flask and Postgres.",
                    projects=["Campus event API"],
                ),
                availability=AvailabilityPayload(
                    weekday_hours=2, weekend_hours=4, preferred_windows=["evening"]
                ),
                preferences=PreferencesPayload(
                    learning_formats=["video", "practice"], study_style="Practice-first"
                ),
            ),
        )
        print(f"Seeded demo user: {EMAIL} / {PASSWORD}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
