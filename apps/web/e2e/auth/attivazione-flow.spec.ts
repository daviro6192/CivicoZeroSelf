import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('activation complete flow', () => {
  test('login page has link to activation page', async ({ page }) => {
    await page.goto('/login');

    await page.getByRole('button', { name: /attiva account condomino con qr/i }).click();

    await expect(page).toHaveURL(/\/attivazione$/);
    await expect(page.getByRole('heading', { name: /attiva il tuo account/i })).toBeVisible();
  });

  test('complete step 1 via simulate QR then reach step 2', async ({ page }) => {
    await page.goto('/attivazione');

    await page.getByRole('button', { name: /simula scansione qr/i }).click();

    await expect(page.getByRole('heading', { name: /imposta la password/i })).toBeVisible();
    await expect(page.getByPlaceholder('Minimo 8 caratteri')).toBeVisible();
  });

  test('complete step 1 via manual code then reach step 2', async ({ page }) => {
    await page.goto('/attivazione');

    await page.getByText('Inserisci codice manualmente').click();
    await page.getByPlaceholder('Es. CZ-A1B2-C3D4-E5F6').fill('CZ-TEST-CODE-1234');
    await page.getByRole('button', { name: /attiva$/i }).click();

    await expect(page.getByRole('heading', { name: /imposta la password/i })).toBeVisible();
  });

  test.skip('step indicator updates when advancing to step 2', async ({ page }) => {
    await page.goto('/attivazione');

    await page.getByRole('button', { name: /simula scansione qr/i }).click();

    await expect(page.getByText('Password', { exact: true })).toBeVisible();
  });

  test.skip('submitting password form completes activation and redirects', async ({ page }) => {
    // skipped: requires real backend activation token to complete the flow
    await page.goto('/attivazione');

    await page.getByRole('button', { name: /simula scansione qr/i }).click();
    await page.getByPlaceholder('Minimo 8 caratteri').fill('ValidPass1!');
    await page.getByPlaceholder('Ripeti la password').fill('ValidPass1!');
    await page.locator('#activate-privacy').click();
    await page.locator('#activate-terms').click();
    await page.getByRole('button', { name: /continua/i }).click();

    await expect(page.getByRole('button', { name: /attivazione in corso/i })).toBeVisible();
  });
});
