import { expect, test } from '@playwright/test';

const API = process.env.E2E_API_URL ?? 'http://localhost:8000';

test('study week renders session rows without nested-list errors', async ({ page }) => {
  const email = `study-${Date.now()}@example.com`;
  const register = await page.request.post(`${API}/api/v1/auth/register`, {
    data: { email, password: 'study-2026', name: 'Study Student' },
  });
  expect(register.ok()).toBeTruthy();
  const { access_token } = await register.json();
  await page.goto('/login');
  await page.evaluate((token) => localStorage.setItem('digitwin-token', token), access_token);

  const headers = { Authorization: `Bearer ${access_token}`, 'Content-Type': 'application/json' };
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
  expect((await page.request.post(`${API}/api/v1/roadmaps/generate`, { headers, data: {} })).ok()).toBeTruthy();
  expect((await page.request.post(`${API}/api/v1/study/plans/generate`, { headers, data: {} })).ok()).toBeTruthy();

  const consoleErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });

  await page.goto('/study?view=week');
  await expect(page.getByRole('heading', { name: 'Study workspace' })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole('tab', { name: 'Week' })).toHaveAttribute('data-state', 'active');
  await expect(page.locator('ul > li').first()).toBeVisible({ timeout: 20_000 });

  // Hydration warnings arrive on the console just after the first paint.
  await page.waitForTimeout(750);
  expect(consoleErrors.join('\n')).not.toMatch(/cannot be a descendant of <li>|cannot contain a nested <li>/);
});
