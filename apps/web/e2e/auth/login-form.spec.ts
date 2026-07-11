import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('login form rendering and validation', () => {
  test('page loads with status 200', async ({ page }) => {
    const response = await page.goto('/login');

    expect(response?.status()).toBe(200);
  });

  test('email and password inputs are present and required', async ({ page }) => {
    await page.goto('/login');

    const emailInput = page.locator('#email');
    const passwordInput = page.locator('#password');

    await expect(emailInput).toBeVisible();
    await expect(emailInput).toHaveAttribute('type', 'email');
    await expect(emailInput).toHaveAttribute('required', '');

    await expect(passwordInput).toBeVisible();
    await expect(passwordInput).toHaveAttribute('type', 'password');
    await expect(passwordInput).toHaveAttribute('required', '');
  });

  test('submit button "Accedi" is visible', async ({ page }) => {
    await page.goto('/login');

    await expect(page.getByRole('button', { name: /accedi$/i })).toBeVisible();
  });

  test('description text is visible', async ({ page }) => {
    await page.goto('/login');

    await expect(page.getByText('Accedi alla tua area riservata')).toBeVisible();
  });

  test('empty form submit triggers native validation', async ({ page }) => {
    await page.goto('/login');

    await page.getByRole('button', { name: /accedi$/i }).click();

    await expect(page).toHaveURL(/\/login$/);
  });

  test('passkey button is visible', async ({ page }) => {
    await page.goto('/login');

    await expect(page.getByRole('button', { name: /accedi con passkey/i })).toBeVisible();
  });

  test('logo is visible', async ({ page }) => {
    await page.goto('/login');

    await expect(page.locator('img[alt="CivicoZero"]')).toBeVisible();
  });
});
