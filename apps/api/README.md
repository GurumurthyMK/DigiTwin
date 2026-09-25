# DigiTwin API

FastAPI modular monolith. Phase 2 scope: `identity`, `profile`
(+`education`), `goals`, `skills`, `twin`, `onboarding`.

## Prerequisites

- Python 3.12+
- [`uv`](https://docs.astral.sh/uv/) (or pip)
- PostgreSQL 15+ with a database (local Homebrew example):

```sql
CREATE ROLE digitwin WITH LOGIN PASSWORD 'digitwin' CREATEDB;
CREATE DATABASE digitwin OWNER digitwin;
```

## Run

```bash
cd apps/api
cp .env.example .env   # adjust DATABASE_URL / JWT_SECRET
uv sync
uv run uvicorn digitwin.main:app --reload --port 8000
```

Tables are created automatically on startup in development (`create_all`).
Alembic migrations arrive with production hardening (Phase 7).

Health: `GET http://localhost:8000/health`
Docs: `http://localhost:8000/docs`

## Test

```bash
uv run pytest
```

Tests run against an isolated in-memory SQLite database — never Postgres.

## Lint & format

```bash
uvx ruff check src tests
uvx ruff format --check src tests
```

## Seed a demo account

```bash
uv run python -m digitwin.seed_demo
# demo@digitwin.app / digitwin-demo-2026
```

## Auth model (Phase 2)

- Stateless JWT access tokens (`Authorization: Bearer …`), 7-day expiry.
- `POST /api/v1/auth/logout` is an explicit acknowledgement endpoint;
  the client discards the token. Server-side revocation arrives with
  Redis/token-denylist in a later phase (see `docs/decisions.md` ADR-011).
