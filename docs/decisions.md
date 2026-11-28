# DigiTwin Architecture & Product Decisions

This file records decisions that should remain stable unless explicitly changed.

---

## ADR-001 — DigiTwin is Twin-Centric

DigiTwin is fundamentally a Digital Twin system for student development.

The Twin connects:

- current state
- goals
- skills
- roadmap
- study plan
- activity
- recommendations
- opportunities

---

## ADR-002 — Mobile First

The primary daily student experience is mobile.

The web application provides deeper analytics and planning.

---

## ADR-003 — Modular Monolith

The backend begins as a modular monolith.

Microservices are not introduced without a demonstrated requirement.

---

## ADR-004 — PostgreSQL as Source of Truth

PostgreSQL is the primary persistent datastore.

---

## ADR-005 — AI Does Not Own Business State

AI may recommend or generate structured proposals.

Application/domain logic validates and persists state changes.

---

## ADR-006 — Design System Before Feature Explosion

The product must establish a coherent design system before building large numbers of feature screens.

---

## ADR-007 — Commit Frequently

Development proceeds through small coherent commits.

Large feature dumps should be avoided.

---

## ADR-008 — Current Phase Has Scope Priority

Future-phase functionality should not be implemented early unless it is required by the current phase.

---

## ADR-009 — Mobile Styling Is Token-Based StyleSheet (Phase 1)

The architecture allows NativeWind "or equivalent token-based styling".

Phase 1 mobile uses `StyleSheet` referencing `apps/mobile/constants/tokens.ts`
instead of NativeWind, to keep the dependency footprint small and the
Expo SDK 57 bundle verifiable. NativeWind may be adopted later if
class-based styling proves valuable; components already consume tokens,
so the migration would be stylistic only.

---

## ADR-010 — Mobile Tokens Mirror Shared Tokens (Phase 1)

`@digitwin/tokens` is the design authority. The mobile app mirrors its
values in `apps/mobile/constants/tokens.ts` because Metro does not follow
the workspace symlink without extra monorepo plumbing.

The two files must be kept in sync until a shared build-time import
(e.g. Metro `watchFolders`) is introduced — recommended for Phase 2.

---

## ADR-011 — Stateless JWT Sessions (Phase 2)

Phase 2 authentication uses stateless JWT access tokens (7-day expiry,
bcrypt-hashed passwords, strict Pydantic validation).

`POST /auth/logout` is an explicit acknowledgement endpoint — the client
discards the token. No server-side revocation exists yet. A token
denylist (Redis) and refresh-token rotation arrive with production
hardening (Phase 7). This keeps identity sufficient for onboarding and
Twin state without overbuilding auth.

---

## ADR-012 — Postgres First, Pragmatic Test Isolation (Phase 2)

PostgreSQL remains the source of truth (ADR-004) and is the default
`DATABASE_URL` for the server. Two deliberate compromises:

- Development schema creation uses `create_all` on startup; versioned
  Alembic migrations arrive in Phase 7.
- Pytest runs against isolated in-memory SQLite via dependency override,
  never against Postgres, so tests need no infrastructure.

Portability is protected by using `JSON` columns (not Postgres `ARRAY`)
and timezone-aware timestamps throughout.

---

## ADR-013 — Template Proposer Behind a Validation Gate (Phase 3)

Roadmap generation uses a deterministic `TemplateProposer` over a curated
role knowledge base. Any future AI proposer must produce the same
`RoadmapProposal` contract and pass the same validator (bounds, key
resolution, document order, acyclicity) before persistence — business
constraints live in code, never exclusively in prompts.

The roadmap UI is a dependency-ordered phase timeline, not a node graph:
React Flow (or equivalent) is only justified if comprehension evidence
demands it. Progress is derived from done task minutes (skipped work
excluded from both sides), never stored.

---

## ADR-014 — Deterministic Study Planner With Evidence Loop (Phase 4)

Weekly planning is a pure, rule-ordered function: carry-over first,
dependency order second, day budgets third, with oversized tasks flagged
and the remainder deferred with reasons. Zero budgets yield an empty
plan, never an error; the current week never schedules the past.

Sessions are the executable shadow of roadmap tasks: completion marks
the task done, appends activity evidence, and nudges the linked skill
estimate (+2, capped at target, trailed by a TwinSignal). `missed` is
derived on read, never stored.

Contextual assistance (`/study/assist`) is deterministic and grounded in
owned state — no generic chatbot. An LLM provider may later draft
assist bodies, but facts and state changes stay in this validated layer.

---

## ADR-015 — Honest Matching, Small Human Surface (Phase 5)

Opportunity relevance is weighted skill overlap with disclosed bonuses,
capped at 99 and gated by eligibility (deadlines, status, year) before
any scoring. The UI always pairs a score with its because-list and gaps.

Notifications are idempotent (per-user dedupe keys) and fan out two
ways: hooks on owned events (roadmap, enrollment, session requests) and
an on-launch digest for derived ones (deadlines, missed work).

Tutors and classes are intentionally small — discovery, profiles,
session requests, schedules, enrollment with waitlist — with no
marketplace mechanics until real demand exists.

---

## ADR-016 — Web Depth Without New Dependencies (Phase 6)

The command center adds no chart, graph, or analytics libraries: SVG
charts are built in-house with text summaries for assistive tech, and
the roadmap timeline is arithmetic over estimates, labelled as a
projection. Analytics read only append-only history (activities,
signals, snapshots) with derivations stated in the UI.

Mobile is untouched by Phase 6 except home-panel honesty fixes; all
backend additions are read-only or additive, so shared behavior cannot
regress. The AI workspace stays deterministic — free-form chat waits
for a model provider rather than pretending.

---

## ADR-017 — Production Posture (Phase 7)

- **Auth**: stateless JWT stands; brute force is slowed by an
  in-memory per-IP window on `/auth/*` (edge termination required for
  multi-instance). Production boots refuse the default secret, hide API
  docs, and hide demo entry; the demo seeder refuses production.
- **Schema**: Alembic owns fresh/prod databases (`RUN_MIGRATIONS=true`);
  the dev path stays idempotent. Deferred entities are listed in
  `architecture.md` rather than created speculatively.
- **Reliability/observability**: fixed 500 envelope, request-ID
  correlation, JSON access logs, `/metrics`, DB-aware `/health`,
  optional Sentry. 15s client timeouts with offline-mapped errors.
- **Contrast**: tertiary text raised to 5.11:1 (AA) across all surfaces.
- **Tests**: backend suite is hermetic (throwaway SQLite, no services);
  CI runs all three apps. Browser/device interaction testing remains
  manual — no E2E harness is wired yet.

---

## ADR-018 — Intelligence Without Oracles (Phase 8)

- Goal milestones mirror roadmap phases (linked, rolled up on read) so
  goal progress and trajectory progress cannot disagree.
- Twin stage advances on a counted evidence rule (5 observed sessions),
  never on vibes; missed work trails signals without lowering estimates;
  untracked-skill completions still record evidence.
- Assist actions are validated dispatch over owned state, persisted as
  conversations; free-form chat waits for a model provider.
- Relevance scores stay capped and cited; roadmap focus overlap is an
  appended reason, never a hidden bonus.
- Migrations stay explicit per-revision; the baseline is frozen
  generated DDL, verified by scratch-database round-trips.

---

## ADR-019 — AWS ECS Fargate Deployment (Phase 7+)

Production runs on AWS with Terraform-managed infrastructure: ECS Fargate
for the API and web containers, RDS PostgreSQL in private subnets, an ALB,
ECR, Secrets Manager, and CloudWatch Logs. Mobile ships through EAS and
talks to the same API origin.

The ALB routes `/api/*`, `/health`, and `/metrics` to the API and everything
else to the web app, so the default deployment is same-origin and needs no
CORS. A dedicated API hostname remains optional. The web container resolves
`API_URL` at runtime (`/runtime-config`) rather than only at build time, so
promoting one image across environments does not require a rebuild.

`/health` is a readiness probe (`503` when Postgres is down); `/health/live`
is the liveness probe used by the container runtime. Schema migrations run on
API boot while the service is single-task; multi-task API deployments must
move migrations to a one-off task first. See `docs/deployment-aws.md`.

---

## ADR-020 — Roadmap Work Is Available, Not Locked (Phase 8+)

Phase and milestone status rolls up to `pending`, `active`, or `done`.
`pending` means available/not started — not gated. The UI labels it
"not started". Later phases are ordered guidance; every task remains
actionable, and no UI copy should imply a hard lock that the API does not
enforce.

---

## ADR-021 — Preferences Must Be Wired or Removed (Phase 8+)

A preference control may ship only if a domain/planner path reads it.
Study defaults and interface density were removed from settings because
they were persisted locally but never used. When focus/session-length
preferences become real planning inputs, they return with backend
persistence and tests.
