# How to Run DigiTwin

Prerequisites: Node 22+, Python 3.12+, `uv`, PostgreSQL 15+.

## macOS setup from scratch (Homebrew)

This is the complete native development setup for an Apple Silicon or Intel
Mac. It installs PostgreSQL, Node.js, Python and `uv` with Homebrew, runs the
API and web app as local processes, and needs no Docker.

> Using this walkthrough? You can skip the generic sections 1–3 below; the
> steps here cover the same ground with the macOS-specific details. The other
> sections still apply.

### Step 1 — Install Homebrew

```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

On Apple Silicon (M1/M2/M3/M4), add Homebrew to your shell:

```bash
echo 'eval "$(/opt/homebrew/bin/brew shellenv)"' >> ~/.zprofile
eval "$(/opt/homebrew/bin/brew shellenv)"
```

On Intel Macs Homebrew installs to `/usr/local`. If `brew --version` already
works, skip this; otherwise run:

```bash
echo 'eval "$(/usr/local/bin/brew shellenv)"' >> ~/.zprofile
eval "$(/usr/local/bin/brew shellenv)"
```

Verify: `brew --version`.

### Step 2 — Install the toolchain

```bash
brew install git node@22 python@3.12 postgresql@15 uv
```

Homebrew's versioned formulae are **keg-only**, so add them to your login shell.
The commands below use `brew --prefix`, which works on both Apple Silicon and
Intel:

```bash
echo 'export PATH="$(brew --prefix node@22)/bin:$PATH"' >> ~/.zprofile
echo 'export PATH="$(brew --prefix python@3.12)/bin:$PATH"' >> ~/.zprofile
echo 'export PATH="$(brew --prefix postgresql@15)/bin:$PATH"' >> ~/.zprofile
exec zsh
```

`brew install node` (current release) also satisfies the Node 22+ requirement.
If you use `nvm`, `nvm install 22 && nvm use 22` works instead.

Verify everything before moving on:

```bash
node --version    # v22.x or newer
npm --version
python3 --version # 3.12.x (uv can also manage Python on its own)
uv --version
psql --version    # 15.x
git --version
```

If a command is still missing, open a new terminal window so `~/.zprofile` is
loaded.

### Step 3 — Start PostgreSQL and create the database

```bash
brew services start postgresql@15
brew services list                 # postgresql@15 should say "started"
pg_isready -h localhost -p 5432    # "accepting connections"
```

Homebrew initializes the cluster under **your macOS username**, and there is no
`postgres` role by default. Do **not** use `psql -U postgres` — connect as
yourself and create the project role/database:

```bash
psql -d postgres -c "CREATE ROLE digitwin WITH LOGIN PASSWORD 'digitwin' CREATEDB;"
psql -d postgres -c "CREATE DATABASE digitwin OWNER digitwin;"
```

If PostgreSQL says the role or database already exists, that is safe to ignore.

Test the exact URL the API uses:

```bash
psql "postgresql://digitwin:digitwin@localhost:5432/digitwin" \
  -c "select current_user, current_database();"
```

Expected output: `digitwin | digitwin`.

Server logs (Apple Silicon): `/opt/homebrew/var/log/postgresql@15.log`.
Intel: `/usr/local/var/log/postgresql@15.log`.

### Step 4 — Clone the repository

```bash
mkdir -p ~/Documents/Projects
cd ~/Documents/Projects
git clone https://github.com/GurumurthyMK/DigiTwin.git
cd DigiTwin
```

### Step 5 — Configure and start the API (:8000)

```bash
cd apps/api
cp .env.example .env
uv sync
uv run uvicorn digitwin.main:app --reload --port 8000
```

The example `.env` already points at
`postgresql+psycopg://digitwin:digitwin@localhost:5432/digitwin` and includes
`http://localhost:3000` in `CORS_ORIGINS`. Edit it only if your database
credentials differ. `.env` is git-ignored.

Leave that terminal running. In a **second terminal**:

```bash
curl -s http://localhost:8000/health
# {"ok":true,"db":"up","env":"development","uptime_s":...}
curl -s http://localhost:8000/health/live
# {"ok":true}
```

Optional demo account:

```bash
cd ~/Documents/Projects/DigiTwin/apps/api
uv run python -m digitwin.seed_demo
```

Log in with `demo@digitwin.app` / `digitwin-demo-2026`.

### Step 6 — Install and start the web app (:3000)

From the repository root, in a third terminal:

```bash
cd ~/Documents/Projects/DigiTwin
npm install --workspace=@digitwin/web --include-workspace-root=false
npm run dev --workspace=@digitwin/web
```

Open http://localhost:3000. The first visit compiles the page and can take a
few seconds.

### Step 7 — Optional: mobile on the iOS Simulator

Install the Xcode Command Line Tools (and Xcode from the App Store if you want
the Simulator):

```bash
xcode-select --install
open -a Simulator
```

Then:

```bash
cd ~/Documents/Projects/DigiTwin
npm install --workspace=@digitwin/mobile --include-workspace-root=false
npm run start --workspace=@digitwin/mobile
# press "i" in the Expo terminal to open the iOS Simulator
```

The simulator reaches the API through `localhost`.

For a **physical iPhone/iPad**, the API must listen on your LAN and the app must
point at it:

```bash
# Terminal 1 — API on all interfaces
cd apps/api
uv run uvicorn digitwin.main:app --reload --host 0.0.0.0 --port 8000

# Terminal 2 — find your Mac's LAN IP
ipconfig getifaddr en0

# Terminal 3 — create the mobile env file
cd ~/Documents/Projects/DigiTwin
cp apps/mobile/.env.example apps/mobile/.env
```

Set `EXPO_PUBLIC_API_URL=http://<your-lan-ip>:8000` in
`apps/mobile/.env`, keep the phone on the same Wi-Fi, and allow incoming
connections if macOS asks. The Android emulator uses
`http://10.0.2.2:8000` instead.

### Step 8 — Run the tests

```bash
# Backend (hermetic SQLite — no Postgres required)
cd ~/Documents/Projects/DigiTwin/apps/api
uv run pytest

# Web unit tests
cd ~/Documents/Projects/DigiTwin
npm run test --workspace=@digitwin/web

# Mobile unit tests
npm run test --workspace=@digitwin/mobile
```

Browser E2E starts (or reuses) an API on `:8000` and a production web server on
`:3100`. Build the web app first, and **stop `next dev` before building** — both
share the same `.next` directory:

```bash
# Stop the web dev server (Ctrl+C), then:
cd ~/Documents/Projects/DigiTwin
npm run build --workspace=@digitwin/web
cd apps/web && npx playwright test

# Afterwards, clean and restart dev
cd ~/Documents/Projects/DigiTwin
rm -rf apps/web/.next
npm run dev --workspace=@digitwin/web
```

### Step 9 — Everyday commands

```bash
# PostgreSQL
brew services start postgresql@15
brew services stop postgresql@15
brew services restart postgresql@15
brew services list

# Check which process owns a port
lsof -nP -iTCP:3000 -sTCP:LISTEN
lsof -nP -iTCP:8000 -sTCP:LISTEN
lsof -nP -iTCP:5432 -sTCP:LISTEN

# Stop a stray dev process (replace PID from lsof above)
kill <PID>
```

Ctrl+C stops the API and web dev servers; PostgreSQL keeps running in the
background until you stop it with `brew services`.

### Step 10 — macOS troubleshooting

**`role "postgres" does not exist` or `psql: error: connection ...`**
Homebrew PostgreSQL uses your macOS account as the superuser. Use
`psql -d postgres` (no `-U postgres`), and start the service first:
`brew services start postgresql@15`.

**`psql: command not found`**
The keg-only PATH entry from step 2 is missing. Re-run the `postgresql@15`
PATH line, then `exec zsh` or open a new terminal. As a one-off:
`"$(brew --prefix postgresql@15)/bin/psql" -d postgres`.

**`node: command not found`, or the wrong Node version**
Add the `node@22` PATH line from step 2 and open a new terminal. Check with
`node -v` (must be 22 or newer).

**Port 3000/8000 is already in use**
Find the listener with `lsof -nP -iTCP:<port> -sTCP:LISTEN`, stop that process,
then restart. On a Mac, AirPlay Receiver can also occupy port 5000, but it does
not affect DigiTwin's 3000/8000/5432.

**`/study` or `/settings` returns 500 after a production build**
`next build` and `next dev` share `.next`, so building while the dev server is
running leaves it pointing at deleted vendor chunks. Delete `.next` and restart
`npm run dev --workspace=@digitwin/web`.

**The API is up but web pages are empty**
`curl http://localhost:8000/health` must return `{"ok":true,...}`. If it
returns 503, PostgreSQL is down (`brew services start postgresql@15`); if it
refuses the connection, the API process is not running.

**Physical device cannot reach the API**
Start uvicorn with `--host 0.0.0.0`, use the Mac's `en0` LAN IP, keep both
devices on the same network, and allow Python through the macOS firewall when
prompted.

**Reset the local database (destructive)**
This deletes all local DigiTwin data:

```bash
dropdb digitwin
createdb -O digitwin digitwin
cd ~/Documents/Projects/DigiTwin/apps/api
uv run python -m digitwin.seed_demo   # optional demo data
```

### Step 11 — Optional: run with Docker on macOS

If you prefer containers, install Docker Desktop for Mac, then from the
repository root:

```bash
cp .env.compose.example .env
# Edit .env and replace both "change-me" values; generate secrets with:
openssl rand -hex 32

docker compose up --build
```

This starts PostgreSQL, migrations, the API on `:8000`, and the web app on
`:3000`. Stop native services first (`brew services stop postgresql@15` and
Ctrl+C on the dev servers) so the ports do not collide. `docker compose down`
keeps the database volume; `docker compose down -v` deletes it.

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
- The goal-card ring is **roadmap progress** — finished work versus the current
  roadmap's estimate. Before a roadmap exists the ring stays empty and the card
  says so.
- The bar beneath the ring compares weekly capacity with the required pace and
  shows the real ratio (it can exceed 100% when capacity covers the pace several
  times over). It is not study progress.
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

**"The AI workspace can't answer open-ended questions"**
- That is expected: the workspace exposes validated assist actions grounded in
  your plan and Twin. Free-form chat needs a model provider. Defaults to
  `AI_PROVIDER=disabled`; point it at any OpenAI-compatible endpoint:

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
