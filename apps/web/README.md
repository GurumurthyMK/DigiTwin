# DigiTwin web

Deep planning, analytics and visualization surface. Mobile remains the
daily experience; this app goes deeper rather than duplicating it.

## Develop

```bash
npm install --workspace=@digitwin/web --include-workspace-root=false
npm run dev --workspace=@digitwin/web        # :3000
```

Backend URL defaults to `http://localhost:8000`; override with
`NEXT_PUBLIC_API_URL` for dev/builds, or `API_URL` at container runtime.
`/runtime-config` serves the runtime value to the browser, so a deployed
image can be repointed without rebuilding. Copy `apps/web/.env.example` for
reference.

| Script | Purpose |
|---|---|
| `dev` / `build` / `start` | Next.js lifecycle |
| `typecheck` / `lint` / `test` | `tsc`, eslint (FlatCompat Next config), vitest |

## Structure

- `app/(shell)` — protected workspace: home, roadmap, study, twin, analytics, opportunities, ai, notifications, profile, settings, system (component inventory)
- `app/(auth)` — login/register; `app/(onboarding)` — guided setup flow
- `components/ui` — 18-token design-system primitives; `components/charts` — in-house SVG charts; `components/shell` — sidebar/topbar/palette
- `lib` — typed API client (`api.ts`, 15s timeout, offline-mapped errors), zustand auth store, TanStack Query providers and gates

Auth is a persisted JWT (localStorage). The shell redirects to
`/login` when unauthenticated and to `/onboarding` until the Twin is
seeded. Tab state syncs to `?view=` on study for deep links.
