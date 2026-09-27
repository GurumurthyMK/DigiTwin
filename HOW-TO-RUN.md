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

Browser E2E (needs the API on :8000, starts its own web server on :3100):

```bash
cd apps/web && npx playwright test
```

See `README.md` (production/docker) and `apps/api/README.md`
(migrations, config, observability) for the rest.
