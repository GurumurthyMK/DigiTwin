# Changes and Audit Log

This file records product audits, fixes, and open follow-ups so future sessions and
agents can pick up without re-discovering the same issues. Append new entries at the
top; keep the "Open follow-ups" section current as items are resolved.

---

## 2026-12-03 — UI correctness pass: study hydration, AI workspace, honest goal ring

### Scope

Fix the reported Study console/hydration error and the AI workspace/Goal card copy
issues, clear the remaining dead controls and invalid list markup found in the UI
audit, bring the mobile Goal card in line with the web, and refresh the docs.

### Fixes

- **Study week hydration error** — `WeekGrid` wrapped each row in an `<li>` even
  though `TodayRow` already renders an `<li>`, producing
  "`<li>` cannot be a descendant of `<li>`". The wrapper is now a keyed
  `Fragment`, so each session list has one valid `<li>` level.
  (`apps/web/app/(shell)/study/workspace.tsx`)
- **AI workspace cleanup** — removed the "How this works / Honest boundaries"
  card from the page, dropped the "open-ended chat arrives with a model
  provider" promise from the header, and replaced the internal
  `AI_PROVIDER=disabled` message with product-facing copy. "New session" now
  starts a new conversation instead of silently deleting the persisted one.
  Provider setup stays in the run docs where it belongs.
  (`apps/web/app/(shell)/ai/page.tsx`)
- **Goal ring is now real progress** — web and mobile Goal cards show the live
  roadmap completion in the ring (finished vs estimated minutes). Capacity
  coverage remains a separate bar and now shows the real ratio instead of
  silently clamping at 100%. Before a roadmap exists the ring stays empty and
  the card says so.
  (`apps/web/app/(shell)/home/goal-card.tsx`,
  `apps/mobile/app/(tabs)/index.tsx`; mobile `ProgressRing` accepts a label.)
- **Settings** — removed the dead "Density" control (it wrote a localStorage key
  nothing read) and fixed the `grid ... flex-col` container.
  (`apps/web/app/(shell)/settings/`)
- **Valid list markup** — roadmap phases now render real `<li>` items via
  `StaggerItem as="li"`, and the milestone task list has direct `<li>` children
  instead of a `<div>` wrapper. (`components/motion/entrance.tsx`,
  `apps/web/app/(shell)/roadmap/page.tsx`)
- **Honest empty/error states** — Home matches now distinguishes a failed fetch
  from "no matches", the Twin snapshot line handles a missing snapshot, and the
  skill portrait offers a retry instead of rendering blank.
  (`home/matches.tsx`, `twin/page.tsx`, `twin/portrait.tsx`)
- **Small accessibility fixes** — `Select` no longer wraps a button in a
  `<label>`; the command palette's invalid `listbox` roles are gone (plain
  button lists); tutor subject filters are derived from the catalog instead of a
  hardcoded four.
  (`components/ui/select.tsx`, `components/shell/command-palette.tsx`,
  `app/(shell)/opportunities/learning.tsx`)
- **Dev-only design system** — `/system` now returns 404 in production builds;
  it remains available under `next dev`.
- **Regression test** — `apps/web/e2e/study.spec.ts` creates a user, roadmap and
  current-week plan through the API, opens the Week tab, and asserts the
  session rows render with no nested-list console error.

### Docs

- `HOW-TO-RUN.md` troubleshooting now describes the ring as roadmap progress,
  explains the capacity bar's real ratio, and matches the new AI workspace copy.
- `HOW-TO-RUN.md` gained a complete **macOS setup from scratch (Homebrew)**
  walkthrough: Homebrew/keg-only PATH setup, Homebrew PostgreSQL role/database
  creation, native API/web/mobile commands, tests, everyday commands, macOS
  troubleshooting, and the optional Docker path.
- The old P3 follow-up "100% capacity ring can be misread as roadmap progress"
  is marked resolved in this log.

### Verification

| Area | Command | Result |
|---|---|---|
| Backend tests | `cd apps/api && uv run pytest -q` | **76 passed** (5 upstream deprecation warnings) |
| web typecheck | `cd apps/web && npx tsc --noEmit` | Clean |
| web lint | `cd apps/web && npx eslint .` | Clean |
| web unit tests | `cd apps/web && npx vitest run` | **5 passed** |
| web production build | `npm run build --workspace=@digitwin/web` | Success |
| web E2E | `cd apps/web && npx playwright test` | **7 passed** (includes the new Study week test) |
| mobile typecheck | `cd apps/mobile && npx tsc --noEmit` | Clean |
| mobile lint | `cd apps/mobile && npx eslint .` | Clean |
| mobile unit tests | `cd apps/mobile && npx vitest run` | **19 passed** |

### Note

`next build` and `next dev` share `.next`. Running a production build while the
dev server is live leaves the dev server pointing at removed vendor chunks
(`ENOENT ... vendor-chunks/@radix-ui.js`). Stop the dev server before building,
or delete `.next` and restart it afterwards — documented here so the next
session does not re-diagnose the 500.

---

## 2026-11-28 — Production readiness and AWS deployment setup

### Scope

Clear the audit follow-ups that could be fixed safely, harden the runtime for
production, and add a complete AWS deployment path that can be activated when
the final hosting addresses are provided.

### Product fixes

- **Roadmap semantics** — unstarted phases/milestones now report `pending`
  instead of `locked`; web and mobile label it **“not started”** and use a
  neutral circle icon. Nothing in the trajectory is actually gated.
  (`apps/api/src/digitwin/domains/roadmap/service.py`, `models.py`, web/mobile
  roadmap screens, `tests/test_intelligence.py`.)
- **Settings honesty** — removed the web/mobile “study defaults” controls and
  the mobile “interface density” control, which were saved locally but never
  read. The settings page now only promises what it delivers (appearance +
  account). (`apps/web/app/(shell)/settings/`, `apps/mobile/app/settings.tsx`.)
- **Analytics empty chart** — an all-zero series no longer invents a
  `0.5`/`1.0` axis (`apps/web/components/charts/charts.tsx`).
- **Demo seed** — now generates a roadmap and current-week study plan, so a
  fresh demo no longer starts on empty Home/Roadmap/Study states
  (`apps/api/src/digitwin/seed_demo.py`).

### Production hardening

- `/health` is now a readiness probe: **HTTP 503** when PostgreSQL is
  unreachable. `/health/live` is the dependency-free liveness probe.
  Docker/ECS use the liveness route; the ALB uses `/health`.
- Baseline security headers on every API response (`nosniff`, frame deny,
  referrer policy, permissions policy, HSTS in production).
- Uvicorn runs with proxy headers behind the ALB so the auth rate limiter
  sees the real client IP.
- The web container reads `API_URL` at **runtime** via `/runtime-config`, so
  the same image can be pointed at another API without rebuilding.
  `NEXT_PUBLIC_API_URL` remains the build-time/dev fallback.

### AWS deployment

- `infra/terraform/` — VPC (public/private subnets + NAT), ECS Fargate
  services, RDS PostgreSQL, ALB with same-origin `/api/*` routing, ECR,
  Secrets Manager, CloudWatch logs, optional Route53/ACM.
- `.github/workflows/deploy-aws.yml` — manual build/push/roll deployment
  using GitHub OIDC.
- `docs/deployment-aws.md` — full runbook, including the exact placeholders
  to fill when the final addresses arrive.
- Mobile: EAS production profile uses `EXPO_PUBLIC_ENABLE_DEMO=false` and an
  EAS environment for `EXPO_PUBLIC_API_URL`.

### CI improvements

- Playwright now starts a throwaway SQLite API itself; CI runs the E2E suite.
- CI runs the mobile Vitest suite (previously typecheck/lint only).

### Verification

| Area | Command | Result |
|---|---|---|
| Backend tests | `cd apps/api && uv run pytest -q` | **76 passed** |
| Backend lint/format | `uv tool run ruff check src tests` / `format --check` | Clean |
| Web typecheck/lint | `npx tsc --noEmit` / `npx eslint .` | Clean |
| Web unit tests | `npx vitest run` | **5 passed** |
| Web production build | `npm run build` | Success |
| Runtime config | `API_URL=https://api.example.com npx next start` | `/runtime-config` returns the injected origin |
| Mobile typecheck/lint | `npx tsc --noEmit` / `npx eslint .` | Clean |
| Mobile tests | `npx vitest run` | **19 passed** |
| Terraform | `terraform fmt -check` / `validate` | Clean |
| API image | `docker build -f apps/api/Dockerfile .` | Built; `/health` + `/health/live` returned 200 |
| Web image | `docker build -f apps/web/Dockerfile .` | Built |

### Still open (needs real addresses or product decisions)

- Provide ACM certificate + final `api_domain` / `web_domain` / hosted zone,
  then re-apply Terraform and rebuild the mobile app.
- Decide whether “daily focus” / “session length” preferences should become a
  real planning input (removed from the UI for now).
- Multi-task API deployments still need migrations moved to a one-off ECS
  task (documented in `docs/deployment-aws.md`).
- Empty roadmap/plan still uses HTTP 404 by design; the UI handles it.

---

## 2026-11-25 — Full-stack health audit and front-end fixes

### Scope

End-to-end audit of the DigiTwin product (web, API, mobile): understand the product,
run every test suite, exercise the live UI, and report defects. Clear front-end
regressions found during the audit were fixed; product/UX gaps were documented rather
than silently changed.

### Commits

| Commit | Title | Files |
|---|---|---|
| `d7494ba` | `fix(web): prevent horizontal overflow on narrow viewports` | `apps/web/components/ui/tabs.tsx`, `apps/web/app/(shell)/study/page.tsx`, `apps/web/app/(shell)/opportunities/discover.tsx`, `apps/web/app/(shell)/roadmap/page.tsx` |
| `94f5b3b` | `fix(web): wire home actions and add command palette keyboard support` | `apps/web/app/(shell)/home/home-header.tsx`, `apps/web/components/shell/command-palette.tsx` |
| `0aaaacb` | `fix(mobile): use time-neutral welcome greeting` | `apps/mobile/app/(tabs)/index.tsx` |

All commits are on `main`. No backend changes were made.

### Verification results

| Area | Command | Result |
|---|---|---|
| Backend tests | `cd apps/api && uv run pytest -q` | **75 passed** (5 upstream Starlette deprecation warnings) |
| Backend lint | `cd apps/api && uv tool run ruff check src tests` | Clean |
| Backend format | `cd apps/api && uv tool run ruff format --check src tests` | 97 files already formatted |
| Web typecheck | `cd apps/web && npx tsc --noEmit` | Clean |
| Web lint | `cd apps/web && npx eslint .` | Clean |
| Web unit tests | `cd apps/web && npx vitest run` | **5 passed** |
| Web production build | `cd apps/web && npm run build` | Success, 18 routes |
| Web E2E | `cd apps/web && npx playwright test` | **6 passed** (auth, onboarding journey, roadmap generation) |
| Mobile typecheck | `cd apps/mobile && npx tsc --noEmit` | Clean |
| Mobile lint | `cd apps/mobile && npx eslint .` | Clean |
| Mobile tests | `cd apps/mobile && npx vitest run` | **19 passed** (offline demo store) |
| Mobile web export | `cd apps/mobile && EXPO_PUBLIC_ENABLE_DEMO=true npx expo export --platform web` | Success |

Live UI audit: all 11 web routes at 1440×900 and 390×844, plus roadmap and
opportunity tabs, with console/network capture. **Zero console errors** once roadmap
and study-plan data existed.

Flows exercised successfully:

- Complete a roadmap task → progress moved off 0%.
- Complete a study session → remaining minutes changed 115 → 70.
- Grounded AI "Explain today" → response rendered.
- Opportunity save, search filtering, and detail sheet.
- Theme switch and persistence after reload.
- Twin tabs and snapshot history.
- Command palette navigation and Home CTAs (after fixes).

### Environment used for the audit

PostgreSQL was not running locally, so the API ran against a temporary SQLite database:

```bash
cd apps/api
DATABASE_URL="sqlite:///$TMPDIR/digitwin-health.db" \
  uv run uvicorn digitwin.main:app --port 8000
```

Demo data:

```bash
cd apps/api
uv run python -m digitwin.seed_demo          # demo@digitwin.app / digitwin-demo-2026
# then, authenticated as the demo user:
# POST /api/v1/roadmaps/generate   {}
# POST /api/v1/study/plans/generate {}
```

Web production server:

```bash
cd apps/web
npx next start -p 3100
```

`NEXT_PUBLIC_API_URL` is inlined at build time, so rebuild after changing it.

> Local note: `uvx` fails in this environment because `~/.local/bin/uv` is missing.
> Use `uv tool run <tool>` instead.

### Issues fixed

#### 1. Horizontal overflow on mobile (high)

At a 390px viewport, three pages were wider than the screen and clipped content:

| Page | Content width before | After |
|---|---|---|
| `/study` | 595px | 390px |
| `/opportunities` | 662px | 390px |
| `/roadmap` tab strip | 504px | 390px |
| `/roadmap` History tab | 396px | 390px |

Cause: `truncate`/nowrap content forced grid and flex tracks past the viewport, and the
tab strip had no scroll container.

Fix:

- `apps/web/components/ui/tabs.tsx` — tab list wrapped in `overflow-x-auto`; triggers
  get `whitespace-nowrap`.
- `apps/web/app/(shell)/study/page.tsx` — `min-w-0` on both content columns.
- `apps/web/app/(shell)/opportunities/discover.tsx` — `min-w-0` on the opportunity card.
- `apps/web/app/(shell)/roadmap/page.tsx` — History list uses `flex flex-col` with
  `min-w-0` items.

Verified every route and both tab sets at 390px: `scrollWidth === clientWidth`.

#### 2. Dead Home CTAs (high)

"View plan" and "Continue studying" were plain `Button`s with no handlers.

Fix (`apps/web/app/(shell)/home/home-header.tsx`): both are now `next/link` elements
styled with `buttonVariants`, pointing at `/study?view=week` and `/study?view=today`.
Verified navigation and correct active tab.

#### 3. Command palette ignored keyboard input (medium)

⌘K opened the palette, but results could only be clicked.

Fix (`apps/web/components/shell/command-palette.tsx`): ArrowUp/ArrowDown selection,
Enter to navigate, hover highlight, and selection reset when the query changes.
Verified `⌘K → "twin" → Enter` navigates to `/twin`.

#### 4. Hardcoded "Good evening" greeting (low)

Web and mobile always greeted users with "Good evening" regardless of time.

Fix: both now show `Welcome back, {firstName}.` — time-neutral and hydration-safe.

#### 5. Duplicated roadmap version label (low)

Header read `TEMPLATE-V1 · V1`.

Fix (`apps/web/app/(shell)/roadmap/page.tsx`): eyebrow is now `Trajectory · v{version}`.

### Open follow-ups

These were found during the audit but intentionally **not** changed. They need product
or backend decisions.

#### P2 — Settings contain non-functional preferences

- Web and mobile "Study defaults" (daily focus, session length) are persisted locally
  but never read by the planner. Copy says "Used when shaping your plans", which is
  currently untrue.
  - `apps/web/app/(shell)/settings/study-defaults-form.tsx` (`digitwin-focus-goal`,
    `digitwin-session-length`)
  - `apps/mobile/app/settings.tsx`
- Mobile "Interface density" is saved but never applied (`digitwin-density`).
- Web Settings description promises "notification preferences" that do not exist
  (`apps/web/app/(shell)/settings/page.tsx`).

Recommendation: either wire these values into planning/preferences, or relabel/remove
them so the UI does not overpromise.

#### P2 — Roadmap "locked" semantics are misleading

Every unstarted phase and milestone shows **locked**, including Phase 1, while the page
says "You are here: Foundations → Python fluency" and the task checkboxes are
actionable. `locked` currently only means "no task started yet".

- Source: `apps/api/src/digitwin/domains/roadmap/service.py` — `_rollup()` returns
  `"locked"` for any unstarted task set.
- Existing tests expect `active` only after a task changes, so changing this requires a
  deliberate test update.

Recommendation: introduce `pending`/`available` for the first actionable phase, or
change the badge copy to "not started".

#### P2 — CI and coverage gaps

- `.github/workflows/ci.yml` does not run the Playwright E2E suite.
- CI does not run the mobile Vitest suite (only typecheck/lint).
- Web unit coverage is 5 utility tests; mobile coverage is 19 demo-store tests. No
  component tests.
- E2E depends on a separately running API, making it easy to omit.

Recommendation: add E2E with a SQLite API service and run mobile tests in CI.

#### P3 — Demo seed starts with an empty trajectory

`apps/api/src/digitwin/seed_demo.py` creates the profile and Twin but not a roadmap or
study plan. A fresh demo shows empty Home/Roadmap/Study states and logs expected 404s
for `/api/v1/roadmaps/current` and `/api/v1/study/plans/current`.

Recommendation: generate a roadmap and current-week plan during seeding.

#### P3 — Mobile primary nav relies on hidden horizontal scroll

At 390px only Home/Roadmap/Study/Digital Twin are visible; Analytics, Opportunities,
AI, Profile, and Settings sit off-screen with no fade or scroll affordance.

Recommendation: add an edge fade or a "More" item.

#### P3 — Minor polish

- Analytics all-zero chart still shows y-axis ticks `1` and `0.5`.
- ~~Home's 100% capacity ring can be misread as roadmap progress despite the explicit
  "pace coverage, not roadmap progress" label.~~ Resolved 2026-12-03: the ring now
  shows roadmap progress; capacity coverage is a labelled bar with the real ratio.
- Empty roadmap/plan is represented by HTTP 404, producing console errors even though
  the UI handles it correctly.
- Design-system skeleton demo has no section title (dev-only page).
- Profile page is very sparse at desktop width.

#### P3 — Ops note

`/health` returns HTTP 200 even when the database is down
(`{"ok": false, "db": "down"}`). External monitors must inspect the body, or the
endpoint should return 503.

### Audit limitations

- Mobile was validated statically (typecheck/lint/unit tests + web export), not on a
  simulator or device.
- The mobile web export cannot enter demo mode because `expo-secure-store` has no web
  implementation. This is expected for a native-target app and does not affect native
  builds.

### Suggested next steps

1. Decide whether study defaults/density should affect planning; then either implement
   or remove the controls.
2. Fix roadmap phase/milestone status semantics (`locked` vs `not started`/`available`).
3. Extend CI with Playwright E2E (SQLite-backed API) and mobile Vitest.
4. Make `seed_demo` produce a roadmap and study plan for a complete demo experience.
