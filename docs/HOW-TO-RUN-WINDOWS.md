# DigiTwin on Windows: Setup and Run Guide

This guide is for a fresh Windows 10/11 computer. It runs the **DigiTwin
web app, FastAPI backend, and PostgreSQL database using Docker**.

You do **not** need to install Python, Node.js, npm, or PostgreSQL
locally for this workflow. Docker runs those components in containers.

## What you'll run

-   **Web app:** http://localhost:3000
-   **API health check:** http://localhost:8000/health
-   **PostgreSQL:** available to the containers only; it is not
    published to your Windows host.

The API's interactive documentation is disabled in production mode, so
`/docs` returning 404 is expected.

------------------------------------------------------------------------

## 1. Install prerequisites

### A. Install Git

Download and install Git for Windows: https://git-scm.com/download/win

Open PowerShell and verify:

``` powershell
git --version
```

If you don't want to install Git, download the repository ZIP from the
project owner's repository page and extract it instead. You need the
actual repository URL or ZIP from the project owner.

### B. Install WSL 2

1.  Open **PowerShell as Administrator**.
2.  Run:

``` powershell
wsl --install
```

3.  Restart Windows if prompted.
4.  Finish any first-run Linux username/password setup.
5.  Verify:

``` powershell
wsl --status
```

If WSL is already installed, continue. If the command is unsupported on
your Windows version, follow Microsoft's guide:
https://learn.microsoft.com/windows/wsl/install

### C. Install Docker Desktop

1.  Download Docker Desktop for Windows:
    https://www.docker.com/products/docker-desktop/
2.  Install it, choosing the **WSL 2 backend** if prompted.
3.  Restart if requested.
4.  Launch Docker Desktop and wait until it says the engine is running.

Docker Desktop includes the Docker CLI and Compose. You do not need to
separately install Docker Engine, Docker Compose, Python, Node.js, or
PostgreSQL.

In a **new PowerShell window**, verify:

``` powershell
docker --version
docker compose version
docker info
```

All three commands should work. If `docker info` cannot connect to the
engine, open Docker Desktop and wait for it to finish starting.

------------------------------------------------------------------------

## 2. Download DigiTwin

Use one of these methods.

### Option A: Clone with Git

The project owner must provide the repository URL. In PowerShell:

``` powershell
cd $HOME\Documents
git clone <REPOSITORY_URL> DigiTwin
cd DigiTwin
```

Replace `<REPOSITORY_URL>` with the real URL; do not type the angle
brackets. For a private repository, you need access permission.

### Option B: Download a ZIP

Download the project ZIP from the location provided by the project
owner, extract it to a folder such as `Documents\DigiTwin`, then open
PowerShell in that folder.

Confirm the folder contains `docker-compose.yml` and
`.env.compose.example`:

``` powershell
Get-ChildItem
```

**Run the rest of the commands from the project root**, the folder
containing `docker-compose.yml`.

------------------------------------------------------------------------

## 3. Create the environment file

DigiTwin's Compose setup requires two secrets:

-   `POSTGRES_PASSWORD`: PostgreSQL password.
-   `JWT_SECRET`: secret used to sign authentication tokens.

Create the environment file:

``` powershell
Copy-Item .env.compose.example .env
```

Generate two different random secrets and insert them into `.env`
without printing them:

``` powershell
$postgresPassword = [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
$jwtSecret = [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))

$envText = Get-Content .env -Raw
$envText = $envText.Replace('POSTGRES_PASSWORD=', "POSTGRES_PASSWORD=$postgresPassword")
$envText = $envText.Replace('JWT_SECRET=', "JWT_SECRET=$jwtSecret")
Set-Content -Path .env -Value $envText -NoNewline

Remove-Variable postgresPassword, jwtSecret, envText
```

This assumes `.env.compose.example` has blank `POSTGRES_PASSWORD=` and
`JWT_SECRET=` values. If it contains placeholder values after the equals
signs, open `.env` in Notepad and replace those values with two
different random secrets.

**Keep \`.env private. Never send it to anyone, upload it, or commit it
to Git.**

For the normal local Compose setup, you generally do not need to change
other settings. The stack runs in production mode, applies database
migrations at API startup, seeds product catalog/learning data, and
disables the public demo-login feature in the web app.

------------------------------------------------------------------------

## 4. Validate the configuration

From the project root:

``` powershell
docker compose config
```

This checks the Compose YAML and required variables. It prints the
resolved configuration, which can include secrets. **Do not share its
output publicly.**

If a variable is missing, confirm `.env` is in the same directory as
`docker-compose.yml` and contains both `POSTGRES_PASSWORD` and
`JWT_SECRET`.

------------------------------------------------------------------------

## 5. Build and start DigiTwin

Run:

``` powershell
docker compose up --build -d
```

The first run may take several minutes while Docker downloads images and
builds the web and API images.

Check service status:

``` powershell
docker compose ps
```

View logs if something is starting slowly or has exited:

``` powershell
docker compose logs --tail 100
```

Or inspect a specific service:

``` powershell
docker compose logs --tail 100 api
docker compose logs --tail 100 web
docker compose logs --tail 100 db
```

The API applies migrations and initializes product catalog/learning data
during startup. Wait for startup to finish before testing the app.

Open:

-   http://localhost:3000
-   http://localhost:8000/health

A healthy health-check response should indicate that the API is OK and
the database is up. In production mode, `/docs` returning 404 is
expected.

------------------------------------------------------------------------

## 6. Everyday commands

Run these from the project root.

**Start services:**

``` powershell
docker compose up -d
```

**Rebuild after project changes:**

``` powershell
docker compose up --build -d
```

**Show status:**

``` powershell
docker compose ps
```

**Follow all logs** (press `Ctrl+C` to stop following logs; containers
keep running):

``` powershell
docker compose logs -f
```

**Follow API logs:**

``` powershell
docker compose logs -f api
```

**Stop services while keeping database data:**

``` powershell
docker compose down
```

Start again later with `docker compose up -d`. A normal
`docker compose down` preserves the PostgreSQL volume.

------------------------------------------------------------------------

## 7. Troubleshooting

### Docker cannot connect to the engine

Open Docker Desktop, wait for it to report that Docker is running, then
try:

``` powershell
docker info
```

Retry the Compose command afterward.

### `POSTGRES_PASSWORD` or `JWT_SECRET` is missing

Confirm you are in the folder containing `docker-compose.yml` and that
`.env` exists:

``` powershell
Get-Location
Test-Path .env
```

If necessary, repeat Section 3. Do not paste secrets into chat or issue
trackers.

### Port 3000 or 8000 is already in use

Another app may already be using the web or API port. Close that
application and retry:

``` powershell
docker compose up -d
```

Inspect Windows listeners with:

``` powershell
Get-NetTCPConnection -State Listen -LocalPort 3000,8000 -ErrorAction SilentlyContinue
```

The provided Compose setup does not publish PostgreSQL port 5432. Do not
expose the database port just to make the app work.

### A container exits or the page does not load

Run:

``` powershell
docker compose ps
docker compose logs --tail 150 api
docker compose logs --tail 150 web
docker compose logs --tail 150 db
```

Share relevant error lines with the project owner only after removing
passwords, tokens, and other secrets.

### Web app calls `localhost:8000` unexpectedly

`NEXT_PUBLIC_API_URL` is embedded in the Next.js bundle at **image build
time**. If the API URL configuration changes, rebuild the web image:

``` powershell
docker compose build --no-cache web
docker compose up -d web
```

For the standard local setup, the expected browser-facing API URL is
`http://localhost:8000`.

### Database migration errors

Do not immediately delete the database volume. It may contain data you
need. Ask the project owner to inspect the migration error first.

### Docker runs out of disk space

Check Docker Desktop's available disk space. Avoid pruning volumes
unless you are certain they contain no data you need.

------------------------------------------------------------------------

## 8. Reset everything (destructive)

Only use this if you intentionally want to delete the local database and
start over.

``` powershell
docker compose down -v
docker compose up --build -d
```

**Warning:** `docker compose down -v` permanently deletes the
Compose-managed PostgreSQL volume and all data stored in it. Do not use
it as routine troubleshooting.

------------------------------------------------------------------------

## 9. Optional: Android/mobile app

This guide runs the **web app + API + database**; it does not build the
Android app.

For a product walkthrough, ask the project owner for the latest EAS
preview APK if available. The offline demo is separate from connecting
the mobile app to a locally hosted Windows backend.

Local Expo/Android development is a separate setup involving Node.js and
Android tooling. You do not need those tools just to run the web
version.

------------------------------------------------------------------------

## Quick start after setup

Once Docker Desktop is running, the project is downloaded, and `.env` is
configured:

``` powershell
docker compose up -d
```

Then visit http://localhost:3000.

To stop the stack without deleting data:

``` powershell
docker compose down
```

If anything fails, check `docker compose ps` and the service logs before
changing configuration.
