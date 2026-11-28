# How to Run DigiTwin

Prerequisites: Node 22+, Python 3.12+, `uv`, PostgreSQL 15+.

## 1. Database

```bash
psql -U postgres -c "CREATE ROLE digitwin WITH LOGIN PASSWORD 'digitwin' CREATEDB;"
psql -U postgres -c "CREATE DATABASE digitwin OWNER digitwin;"
```

## 2. Backend (:8000)

```bash
cd apps/api && cp .env.example .env
uv sync && uv run uvicorn digitwin.main:app --reload --port 8000
```

Health check: `curl http://localhost:8000/health` → `{"ok":true,"db":"up",...}`.
It returns HTTP 503 when Postgres is unreachable; `/health/live` is the
dependency-free liveness probe.

Optional demo account: `uv run python -m digitwin.seed_demo`
(login with `demo@digitwin.app` / `digitwin-demo-2026`).

## 3. Web (:3000)

```bash
npm install --workspace=@digitwin/web --include-workspace-root=false
npm run dev --workspace=@digitwin/web
```  

Open http://localhost:3000.

## 4. Mobile (Expo Go / simulator)

```bash
npm install --workspace=@digitwin/mobile --include-workspace-root=false
npm run start --workspace=@digitwin/mobile
```

Point the app at your machine's LAN URL if testing on a physical
device (the default `localhost:8000` only works on simulators).

## 5. Verify

```bash
cd apps/api && uv run pytest              # backend, hermetic SQLite
npm run test --workspace=@digitwin/web    # web unit tests
```

Browser E2E (starts its own SQLite-backed API and a web server on :3100;
build the web app first):

```bash
npm run build --workspace=@digitwin/web
cd apps/web && npx playwright test
```

## 6. Troubleshooting

**"The seeded data looks wrong / shows 100%"**
- The numbers on Home are *your* onboarding self-assessment, stored verbatim.
  The demo seed (`uv run python -m digitwin.seed_demo`) creates a separate
  account (`demo@digitwin.app` / `digitwin-demo-2026`, AI Engineer, Python 72%)
  — it never touches accounts you register yourself.
- The goal-card ring is **capacity coverage, not progress**: weekly capacity
  (5 × weekday + 2 × weekend hours) vs the required pace (300h over the goal
  timeline). 13.5h/wk vs ~6.9h/wk shows 100% — "capacity covers the required
  pace", nothing is complete. The card labels this explicitly.
- A self-assessed skill (e.g. DBMS 100%) immediately shows its band
  ("strong") until real sessions add evidence — the card notes "self-assessed".

**"The web loads but functionality does nothing"**
- Is the API actually up? `curl http://localhost:8000/health` must return
  `{"ok":true,...}`. Without it every page falls back to empty/error states.
- In Docker, the web container reads `API_URL` at runtime, so you can point
  the same image at another API without rebuilding. `NEXT_PUBLIC_API_URL`
  remains a build-time fallback for static/dev builds.
- CORS: the web origin (`http://localhost:3000`) must be in the API's
  `CORS_ORIGINS` (dev default already includes it).

**"The AI workspace answers questions with 'chat is not enabled'"**
- Free-form chat needs a model provider. Defaults to `AI_PROVIDER=disabled`;
  point it at any OpenAI-compatible endpoint:

```bash
AI_PROVIDER=openai_compatible
AI_BASE_URL=https://api.openai.com/v1   # or http://localhost:11434/v1 for Ollama
AI_MODEL=gpt-4o-mini
AI_API_KEY=sk-...
```

  The grounded actions (explain today / progress / adjustments / compress)
  work without any provider — they read your plan and Twin directly.

See `README.md` (production/docker) and `apps/api/README.md`
(migrations, config, observability) for the rest.
