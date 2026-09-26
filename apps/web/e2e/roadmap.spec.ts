import { expect, test } from '@playwright/test';

const API = process.env.E2E_API_URL ?? 'http://localhost:8000';

/** Authenticate via API, then exercise the roadmap UI as that user. */
async function loginAs(page: import('@playwright/test').Page, email: string) {
  const res = await page.request.post(`${API}/api/v1/auth/register`, {
    data: { email, password: 'roadmap-2026', name: 'Roadmap Rover' },
  });
  expect(res.ok()).toBeTruthy();
  const { access_token } = await res.json();
  await page.goto('/login');
  await page.evaluate((token) => localStorage.setItem('digitwin-token', token), access_token);
}

test('generate roadmap from empty state', async ({ page }) => {
  await loginAs(page, `road-${Date.now()}@example.com`);
  // Complete onboarding quickly through the API surface the UI uses.
  const token = await page.evaluate(() => localStorage.getItem('digitwin-token'));
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  const onboard = await page.request.post(`${API}/api/v1/onboarding/complete`, {
    headers,
    data: {
      education: { university: 'U', degree: 'B', department: 'C', year: 1, semester: 1, subjects: [] },
      skills: [{ name: 'Python', confidence: 40 }],
      goal: { target_role: 'Backend Engineer', timeline_months: 6 },
      current_state: {},
      availability: { weekday_hours: 2, weekend_hours: 2 },
      preferences: {},
    },
  });
  expect(onboard.ok()).toBeTruthy();

  await page.goto('/roadmap');
  await expect(page.getByRole('heading', { name: 'No roadmap yet' })).toBeVisible();
  await page.getByRole('button', { name: 'Generate my roadmap' }).click();
  await expect(page.getByText('You are here:', { exact: false })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole('tab', { name: 'Timeline' })).toBeVisible();
});
