"""Production hardening: rate limits, correlation, guards, observability."""

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from digitwin.core.middleware import AuthRateLimitMiddleware


def tiny_app(limit: int) -> FastAPI:
    app = FastAPI()

    @app.post("/api/v1/auth/login")
    def login():
        return {"ok": True}

    @app.get("/api/v1/twin")
    def twin():
        return {"ok": True}

    app.add_middleware(AuthRateLimitMiddleware, requests_per_minute=limit)
    return app


def test_auth_rate_limit_returns_429():
    client = TestClient(tiny_app(limit=2))
    assert client.post("/api/v1/auth/login").status_code == 200
    assert client.post("/api/v1/auth/login").status_code == 200
    limited = client.post("/api/v1/auth/login")
    assert limited.status_code == 429
    assert "wait a minute" in limited.json()["detail"]
    # Non-auth routes are untouched.
    assert client.get("/api/v1/twin").status_code == 200


def test_request_id_echo_and_metrics(client):
    first = client.get("/health")
    assert first.status_code == 200
    assert first.headers.get("x-request-id")
    second = client.get("/health", headers={"x-request-id": "abc123"})
    assert second.headers.get("x-request-id") == "abc123"
    metrics = client.get("/metrics").json()
    assert metrics["requests_total"] >= 2
    assert metrics["avg_latency_ms"] >= 0
    assert metrics["uptime_s"] >= 0


def test_health_reports_shape(client):
    body = client.get("/health").json()
    assert set(body) == {"ok", "db", "env", "uptime_s"}
    assert body["db"] == "up"
    assert body["ok"] is True
    assert client.get("/health/live").status_code == 200


def test_health_returns_503_when_database_is_down(client, monkeypatch):
    from sqlalchemy.exc import SQLAlchemyError

    from digitwin import main

    class BrokenEngine:
        def connect(self):
            raise SQLAlchemyError("database unavailable")

    monkeypatch.setattr(main, "engine", BrokenEngine())
    res = client.get("/health")
    assert res.status_code == 503
    assert res.json()["db"] == "down"
    # Liveness must not depend on Postgres.
    assert client.get("/health/live").status_code == 200


def test_production_refuses_default_secret(monkeypatch):
    from digitwin import main

    class FakeSettings:
        env = "production"
        jwt_secret = "dev-only-secret-change-in-production"
        seed_on_startup = False

    monkeypatch.setattr(main, "settings", FakeSettings())
    with pytest.raises(RuntimeError, match="JWT_SECRET"), TestClient(main.app):
        pass
