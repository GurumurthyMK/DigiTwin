import { expect, test } from '@playwright/test';

test('unauthenticated shell redirects to login', async ({ page }) => {
  await page.goto('/home');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
});

test('login validates empty submission', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.locator('form p[role="alert"]')).toContainText('email and password');
});

test('register validates short password', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Full name').fill('E2E Student');
  await page.getByLabel('Email').fill(`e2e-${Date.now()}@example.com`);
  await page.getByLabel('Password').fill('short');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.locator('form p[role="alert"]')).toContainText('at least 8 characters');
});

test('login rejects wrong credentials', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('nobody@example.com');
  await page.getByLabel('Password').fill('wrong-password-1');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.locator('form p[role="alert"]')).toContainText(/incorrect|failed|unavailable/i);
});
