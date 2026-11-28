"""FastAPI application factory + production entrypoint."""

import logging
import os
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from digitwin.core.config import settings
from digitwin.core.middleware import (
    AuthRateLimitMiddleware,
    ObservabilityMiddleware,
    metrics,
)
from digitwin.db.base import Base
from digitwin.db.migrations import ensure_columns
from digitwin.db.session import engine
from digitwin.domains.ai.models import (  # noqa: F401 — registered for create_all
    AIConversation,
    AIInsight,
    AIMessage,
)
from digitwin.domains.ai.router import router as ai_router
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
from digitwin.domains.learning.router import (
    classes_router,
    resources_router,
    tutors_router,
)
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

DEV_JWT_SECRET = "dev-only-secret-change-in-production"

logging.basicConfig(
    level=logging.INFO,
    format='{"time":"%(asctime)s","level":"%(levelname)s","logger":"%(name)s","msg":"%(message)s"}',
)
logger = logging.getLogger("digitwin")

if settings.sentry_dsn:
    try:
        import sentry_sdk

        sentry_sdk.init(dsn=settings.sentry_dsn, environment=settings.env)
        logger.info("sentry enabled")
    except ImportError:
        logger.warning("SENTRY_DSN set but sentry_sdk is not installed")


@asynccontextmanager
async def lifespan(app: FastAPI):
    if settings.env == "production" and settings.jwt_secret == DEV_JWT_SECRET:
        raise RuntimeError(
            "Refusing to boot production with the default JWT secret. "
            "Set JWT_SECRET to a generated value."
        )
    if os.getenv("RUN_MIGRATIONS", "false").lower() == "true":
        # Deploys and compose: Alembic owns the schema, then seeds run.
        from pathlib import Path

        from alembic.config import Config

        from alembic import command

        cfg = Config(str(Path(__file__).resolve().parents[2] / "alembic.ini"))
        command.upgrade(cfg, "head")
    else:
        # Local development: idempotent create + legacy column bridge.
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
    app = FastAPI(
        title=settings.app_name,
        lifespan=lifespan,
        docs_url="/docs" if settings.env != "production" else None,
        redoc_url=None,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.add_middleware(
        AuthRateLimitMiddleware,
        requests_per_minute=settings.rate_limit_auth_per_minute,
    )
    # Added last so request IDs, logs and metrics wrap every layer above.
    app.add_middleware(ObservabilityMiddleware)

    @app.exception_handler(Exception)
    async def unhandled(request: Request, exc: Exception):
        # Never leak internals: fixed shape, correlation via x-request-id.
        logger.exception(
            "unhandled error",
            extra={"path": request.url.path, "method": request.method},
        )
        return JSONResponse(
            status_code=500,
            content={
                "detail": "Something went wrong on our side. Try again — the error was logged.",
                "request_id": request.headers.get("x-request-id"),
            },
        )

    @app.get("/health")
    def health():
        """Readiness probe: 503 when the database cannot be reached.

        Load balancers should target this route so a database outage stops
        traffic instead of serving failing requests. Container liveness
        should use /health/live, which never depends on Postgres.
        """
        try:
            with engine.connect() as conn:
                conn.execute(text("SELECT 1"))
            db = "up"
        except SQLAlchemyError:
            db = "down"
        payload = {
            "ok": db == "up",
            "db": db,
            "env": settings.env,
            "uptime_s": round(time.time() - metrics.started_at, 1),
        }
        return JSONResponse(
            status_code=200 if db == "up" else 503,
            content=payload,
        )

    @app.get("/health/live")
    def liveness():
        """Process liveness probe: independent of downstream dependencies."""
        return {"ok": True}

    @app.get("/metrics")
    def metrics_view():
        return metrics.snapshot()

    for router in (
        identity_router,
        ai_router,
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
        resources_router,
    ):
        app.include_router(router, prefix="/api/v1")
    return app


app = create_app()
