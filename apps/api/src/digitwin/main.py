"""FastAPI application factory + development server entrypoint."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from digitwin.core.config import settings
from digitwin.db.base import Base
from digitwin.db.migrations import ensure_columns
from digitwin.db.session import engine
from digitwin.domains.analytics.router import router as analytics_router
from digitwin.domains.education.models import (
    Education,  # noqa: F401 — registered for create_all
)
from digitwin.domains.goals.models import Goal  # noqa: F401
from digitwin.domains.identity.models import User  # noqa: F401
from digitwin.domains.identity.router import router as identity_router
from digitwin.domains.learning.models import (  # noqa: F401 — registered for create_all
    Class,
    Enrollment,
    Tutor,
    TutorSession,
)
from digitwin.domains.learning.router import classes_router, tutors_router
from digitwin.domains.notifications.models import Notification  # noqa: F401
from digitwin.domains.notifications.router import router as notifications_router
from digitwin.domains.onboarding.router import router as onboarding_router
from digitwin.domains.opportunities.models import (  # noqa: F401
    Opportunity,
    SavedOpportunity,
)
from digitwin.domains.opportunities.router import router as opportunities_router
from digitwin.domains.profile.models import Profile  # noqa: F401
from digitwin.domains.profile.router import router as profile_router
from digitwin.domains.reads import education_router, goals_router, skills_router
from digitwin.domains.roadmap.models import (  # noqa: F401 — registered for create_all
    Roadmap,
    RoadmapMilestone,
    RoadmapPhase,
    RoadmapTask,
)
from digitwin.domains.roadmap.router import router as roadmap_router
from digitwin.domains.skills.models import Skill  # noqa: F401
from digitwin.domains.study.models import (  # noqa: F401 — registered for create_all
    StudyActivity,
    StudyPlan,
    StudySession,
)
from digitwin.domains.study.router import router as study_router
from digitwin.domains.twin.models import Twin, TwinSignal, TwinSnapshot  # noqa: F401
from digitwin.domains.twin.router import router as twin_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Development convenience. Versioned migrations arrive in Phase 7.
    Base.metadata.create_all(bind=engine)
    ensure_columns(engine)
    from digitwin.db.session import SessionLocal
    from digitwin.domains.learning.service import seed_learning
    from digitwin.domains.opportunities.service import seed_catalog

    db = SessionLocal()
    try:
        if settings.seed_on_startup:
            seed_catalog(db)
            seed_learning(db)
    finally:
        db.close()
    yield


def create_app() -> FastAPI:
    app = FastAPI(title=settings.app_name, lifespan=lifespan)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/health")
    def health():
        return {"ok": True}

    for router in (
        identity_router,
        analytics_router,
        onboarding_router,
        profile_router,
        education_router,
        goals_router,
        skills_router,
        twin_router,
        roadmap_router,
        study_router,
        opportunities_router,
        notifications_router,
        tutors_router,
        classes_router,
    ):
        app.include_router(router, prefix="/api/v1")
    return app


app = create_app()
