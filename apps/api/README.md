# DigiTwin API

FastAPI modular monolith. Domains: `identity`, `profile` (+`education`),
`goals`, `skills`, `twin`, `onboarding`, `roadmap`, `study`,
`opportunities`, `notifications`, `learning` (tutors + classes),
`analytics`.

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

Local boot creates tables idempotently (`create_all` + column bridge).
Production boot runs Alembic instead — see Migrations.

Health: `GET http://localhost:8000/health` (readiness; `503` when the DB is
down) and `/health/live` (liveness, no DB dependency).
Metrics: `GET http://localhost:8000/metrics` (counters, latency)
Docs: `http://localhost:8000/docs` (disabled when `ENV=production`)

## Test

```bash
uv run pytest
```

Hermetic: the suite pins `DATABASE_URL` to throwaway SQLite and stubs
the rate limit, so it needs no Postgres, no network, no services.

## Lint & format

```bash
uvx ruff check src tests
uvx ruff format --check src tests
```

## Migrations

```bash
uv run alembic upgrade head            # deploy / fresh environments
uv run alembic revision --autogenerate -m "..."   # after model changes
```

The initial revision (`0226660264bb`) is the full schema baseline.
Databases created by the old dev path already match it; point them once
with `uv run alembic stamp head`. Set `RUN_MIGRATIONS=true` so the app
boot migrates instead of creating tables (compose does this).

## Seed a demo account

```bash
uv run python -m digitwin.seed_demo
# demo@digitwin.app / digitwin-demo-2026
```

Development-only: refuses `ENV=production` without `--force`.

## Configuration

| Variable | Default | Notes |
|---|---|---|
| `ENV` | `development` | `production` hides docs, enforces a real `JWT_SECRET` at boot |
| `DATABASE_URL` | local Postgres | SQLAlchemy URL; tests override to SQLite |
| `JWT_SECRET` | dev-only placeholder | Generate with `openssl rand -hex 32`; boot refuses the default in production |
| `JWT_EXPIRE_DAYS` | `7` | Stateless access tokens |
| `CORS_ORIGINS` | localhost dev ports | Comma-separated allow-list |
| `RUN_MIGRATIONS` | `false` | `true` makes Alembic own the schema on boot |
| `SEED_ON_STARTUP` | `true` | Catalog seeds (idempotent); `false` in tests |
| `RATE_LIMIT_AUTH_PER_MINUTE` | `30` | In-memory per-IP sliding window on `/auth/*`; terminate at the edge for multi-instance deploys |
| `SENTRY_DSN` | empty | Optional error tracking; used only if `sentry_sdk` is installed |

## Auth model

- Stateless JWT access tokens (`Authorization: Bearer …`), 7-day expiry.
- `POST /api/v1/auth/logout` is an explicit acknowledgement endpoint;
  the client discards the token. Server-side revocation needs a
  token-denylist (Redis) — documented debt, see ADR-011.

## Observability

- JSON access logs with `x-request-id` correlation (generated when absent).
- Domain events logged: auth failures, roadmap generation/adaptation,
  rate-limit hits, unhandled errors (never leaked to clients — fixed 500 envelope).
- Scrape `/metrics` for request/error counts and latency; alert on
  `errors_total` growth and `/health` `db != up`. `/health` returns `503`
  when the database is unreachable; `/health/live` stays `200` for
  container liveness.

## Backups

Nightly `pg_dump` via `scripts/backup.sh` (custom format, 14-day
retention). Verify restores quarterly against a scratch database —
an untested backup is not a backup.
