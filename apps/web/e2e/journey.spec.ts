import { expect, test } from '@playwright/test';

/**
 * The client demonstration flow: register → guided setup → seeded Twin.
 * Needs the API running (local Postgres or CI SQLite).
 */
test('register → onboard → twin', async ({ page }) => {
  const email = `journey-${Date.now()}@example.com`;
  await page.goto('/register');
  await page.getByLabel('Full name').fill('Journey Student');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('journey-2026');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/onboarding$/, { timeout: 15_000 });

  // Step 1 — education.
  await expect(page.getByRole('heading', { name: 'Where are you?' })).toBeVisible();
  await page.getByLabel('University').fill('IIT Delhi');
  await page.getByLabel('Degree').fill('B.Tech');
  await page.getByLabel('Department').fill('Computer Science');
  await page.getByRole('button', { name: 'Continue' }).click();

  // Step 2 — skills.
  await expect(page.getByRole('heading', { name: 'What can you do?' })).toBeVisible();
  await page.getByLabel('Skill 1 name').fill('Python');
  await page.getByRole('button', { name: 'Continue' }).click();

  // Step 3 — goal.
  await expect(page.getByRole('heading', { name: 'Where are you going?' })).toBeVisible();
  await page.getByLabel('Target role').fill('Backend Engineer');
  await page.getByRole('button', { name: 'Continue' }).click();

  // Steps 4–5 — availability and preferences keep working defaults.
  await expect(page.getByRole('heading', { name: 'What time do you have?' })).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('heading', { name: 'How do you learn?' })).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();

  // Review → build → success moment.
  await expect(page.getByRole('heading', { name: 'Ready to build your Twin?' })).toBeVisible();
  await page.getByRole('button', { name: 'Build my Twin' }).click();
  await expect(page.getByRole('heading', { name: 'Your Twin is live.' })).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: 'Meet your Twin' }).click();

  // Twin shows the assembled state with evidence.
  await expect(page).toHaveURL(/\/twin$/);
  await expect(page.getByText('Becoming Backend Engineer')).toBeVisible({ timeout: 15_000 });
});
