# DigiTwin mobile

Daily student experience: focused tabs, native sheets, Reanimated
motion with reduced-motion support throughout.

## Develop

```bash
npm install --workspace=@digitwin/mobile --include-workspace-root=false
npm run start --workspace=@digitwin/mobile   # Expo dev server
```

| Script | Purpose |
|---|---|
| `start` / `android` / `ios` | Expo launchers |
| `typecheck` / `lint` | `tsc --noEmit`, eslint |
| `export` | Production iOS bundle to `dist/` |

## API URL

The simulator reaches the Mac via `localhost`. For other targets copy
`.env.example` to `.env` and set `EXPO_PUBLIC_API_URL`:

- Android emulator: `http://10.0.2.2:8000`
- Physical device: `http://<mac-lan-ip>:8000`
- Production: the same API origin the web app uses (see
  [`docs/deployment-aws.md`](../../docs/deployment-aws.md)).

`EXPO_PUBLIC_API_URL` is baked into native builds. For EAS production builds
set it as an EAS environment variable and rebuild when the API host changes:

```bash
eas env:create --name production --visibility plaintext \
  --name EXPO_PUBLIC_API_URL --value "https://<api-or-web-host>"
eas build --profile production --platform all
```

## Structure

- `app/(tabs)` — Home, Roadmap, Study, Twin, AI; `app/(auth)`, `app/(onboarding)` — gated flows
- `app/{opportunities,notifications,profile,settings}.tsx` — stack screens
- `components/ui` — token-based StyleSheet primitives mirroring `@digitwin/tokens` (see ADR-010)
- `lib` — typed API client (15s timeout, offline-mapped errors), SecureStore-backed auth, Query provider

Auth tokens live in SecureStore. The root gate routes by session and
onboarding state; demo entry hides when `EXPO_PUBLIC_ENABLE_DEMO=false`.
