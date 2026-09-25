"""Process-wide engine/session for the running server (overridden in tests)."""

from digitwin.core.config import settings
from digitwin.db.base import make_engine, make_session_factory

engine = make_engine(settings.database_url)
SessionLocal = make_session_factory(engine)
