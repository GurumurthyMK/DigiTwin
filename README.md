# DigiTwin

AI-powered personal development operating system for students: current
reality + desired future + available time → personalized trajectory that
adapts as the student's state changes.

Product and engineering docs live in [`docs/`](docs/) — start with
`product.md`, `architecture.md`, and `decisions.md`. Recent audits, fixes, and open
follow-ups are tracked in [`docs/changes.md`](docs/changes.md).

## Monorepo

| Path | What | Stack |
|---|---|---|
| `apps/api` | Backend API (modular monolith) | FastAPI · SQLAlchemy · PostgreSQL · Alembic · pytest/ruff via `uv` |
| `apps/web` | Deep planning/analytics surface | Next.js 15 · Tailwind v4 · Radix · Motion |
| `apps/mobile` | Daily student experience | Expo SDK 57 · Expo Router · Reanimated |
| `packages/tokens` | Design-token authority | Single-source TS |

## Quickstart (local development)

Prerequisites: Node 22+, Python 3.12+, `uv`, PostgreSQL 15+.

```bash
# 1. Database
psql -U postgres -c "CREATE ROLE digitwin WITH LOGIN PASSWORD 'digitwin' CREATEDB;"
psql -U postgres -c "CREATE DATABASE digitwin OWNER digitwin;"

# 2. Backend (:8000)
cd apps/api && cp .env.example .env
uv sync && uv run uvicorn digitwin.main:app --reload --port 8000
uv run python -m digitwin.seed_demo   # demo@digitwin.app / digitwin-demo-2026

# 3. Web (:3000)
npm install --workspace=@digitwin/web --include-workspace-root=false
npm run dev --workspace=@digitwin/web

# 4. Mobile (Expo Go / simulator)
npm install --workspace=@digitwin/mobile --include-workspace-root=false
npm run start --workspace=@digitwin/mobile
```

## Testing

```bash
cd apps/api && uv run pytest            # hermetic SQLite, no services needed
npm run test --workspace=@digitwin/web  # vitest
```

CI (`.github/workflows/ci.yml`) runs backend lint/format/tests, web
typecheck/lint/test/build, and mobile typecheck/lint on every push.

## Production

Local production composition:

```bash
cp .env.compose.example .env   # fill secrets; never commit
docker compose up --build      # db + migrations + api + web
./scripts/backup.sh            # timestamped pg_dump with retention
```

AWS (ECS Fargate + RDS + ALB + ECR) is provisioned with Terraform and
deployed by GitHub Actions. See [`docs/deployment-aws.md`](docs/deployment-aws.md)
for the full runbook, including the placeholders to fill in when the final
hosting addresses are available.

See `apps/api/README.md` (migrations, monitoring, security model) and
`docs/decisions.md` (ADR-011 through ADR-021) before operating.
