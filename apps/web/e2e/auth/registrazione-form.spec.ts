import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('registration form rendering', () => {
  test('page loads with status 200', async ({ page }) => {
    const response = await page.goto('/registrazione');

    expect(response?.status()).toBe(200);
  });

  test('title heading is visible', async ({ page }) => {
    await page.goto('/registrazione');

    await expect(page.getByRole('heading', { name: /crea il tuo account/i })).toBeVisible();
  });

  test('subtitle is visible', async ({ page }) => {
    await page.goto('/registrazione');

    await expect(page.getByText('Registra il tuo studio di amministrazione')).toBeVisible();
  });

  test('all form fields are present and visible', async ({ page }) => {
    await page.goto('/registrazione');

    await expect(page.getByPlaceholder('Studio Bianchi Amministrazioni')).toBeVisible();
    await expect(page.getByPlaceholder('Marco', { exact: true })).toBeVisible();
    await expect(page.getByPlaceholder('Bianchi', { exact: true })).toBeVisible();
    await expect(page.getByPlaceholder('marco@studiobianchi.it')).toBeVisible();
    await expect(page.getByPlaceholder('+39 02 1234567')).toBeVisible();
    await expect(page.getByPlaceholder('01234567890')).toBeVisible();
    await expect(page.getByPlaceholder('Minimo 8 caratteri')).toBeVisible();
    await expect(page.getByPlaceholder('Ripeti la password')).toBeVisible();
  });

  test('GDPR checkboxes are present', async ({ page }) => {
    await page.goto('/registrazione');

    await expect(page.locator('#privacy')).toBeVisible();
    await expect(page.locator('#terms')).toBeVisible();
    await expect(page.locator('#marketing')).toBeVisible();
  });

  test('submit button is visible and initially disabled', async ({ page }) => {
    await page.goto('/registrazione');

    const submitButton = page.getByRole('button', { name: /registrati$/i });
    await expect(submitButton).toBeVisible();
    await expect(submitButton).toBeDisabled();
  });

  test('login link is visible', async ({ page }) => {
    await page.goto('/registrazione');

    await expect(page.getByRole('button', { name: /accedi/i })).toBeVisible();
  });

  test('turnstile widget is not rendered when site key is empty', async ({ page }) => {
    await page.goto('/registrazione');

    await expect(page.locator('[data-turnstile]')).not.toBeVisible();
  });
});
