import { defineConfig } from '@playwright/test';

const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:3100';
const apiURL = process.env.E2E_API_URL ?? 'http://localhost:8000';

/**
 * Critical web journeys. Playwright starts both services when they are not
 * already running: the API on a throwaway SQLite file (no Postgres needed)
 * and the production web build. Run `npm run build` first locally.
 */
export default defineConfig({
  testDir: './e2e',
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  use: { baseURL, trace: 'retain-on-failure' },
  webServer: [
    {
      command:
        'cd ../api && DATABASE_URL="sqlite:///${TMPDIR:-/tmp}/digitwin-e2e.db" ' +
        'SEED_ON_STARTUP=true RATE_LIMIT_AUTH_PER_MINUTE=10000 ' +
        'uv run uvicorn digitwin.main:app --host 127.0.0.1 --port 8000',
      url: `${apiURL}/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      cwd: import.meta.dirname,
    },
    {
      command: 'npx next start -p 3100',
      url: baseURL,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      cwd: import.meta.dirname,
    },
  ],
});
