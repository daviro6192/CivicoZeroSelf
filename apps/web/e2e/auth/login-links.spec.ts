import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('login page links and CTAs', () => {
  test('"Password dimenticata?" navigates to /recupera-password', async ({ page }) => {
    await page.goto('/login');

    await page.getByRole('link', { name: /password dimenticata/i }).click();

    await expect(page).toHaveURL(/\/recupera-password$/);
  });

  test('"Crea un account" navigates to /registrazione', async ({ page }) => {
    await page.goto('/login');

    await page.getByRole('link', { name: /crea un account/i }).click();

    await expect(page).toHaveURL(/\/registrazione$/);
  });

  test('QR activation button navigates to /attivazione', async ({ page }) => {
    await page.goto('/login');

    await page.getByRole('link', { name: /attiva account condomino con qr/i }).click();

    await expect(page).toHaveURL(/\/attivazione$/);
  });
});
