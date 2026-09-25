"""Isolated test database (in-memory SQLite) with dependency overrides."""

import os
import tempfile

# Must precede any digitwin import: the process engine (used by lifespan)
# also resolves to throwaway SQLite, so the suite needs no Postgres.
_tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp.close()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp.name}"
os.environ["SEED_ON_STARTUP"] = "false"
os.environ["RATE_LIMIT_AUTH_PER_MINUTE"] = "10000"

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from digitwin import main as app_module
from digitwin.core import deps
from digitwin.db.base import Base
from digitwin.domains.learning.service import seed_learning
from digitwin.domains.opportunities.service import seed_catalog


@pytest.fixture()
def client():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSession = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    Base.metadata.create_all(bind=engine)
    seeder = TestingSession()
    try:
        seed_catalog(seeder)
        seed_learning(seeder)
    finally:
        seeder.close()

    def override_db():
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()

    app_module.app.dependency_overrides[deps.get_db] = override_db
    with TestClient(app_module.app) as client:
        yield client
    app_module.app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)
