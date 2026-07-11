import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('activation step 1 rendering and interaction', () => {
  test('page loads with status 200', async ({ page }) => {
    const response = await page.goto('/attivazione');

    expect(response?.status()).toBe(200);
  });

  test('step indicator shows 2 steps', async ({ page }) => {
    await page.goto('/attivazione');

    const steps = page.locator('.flex.items-center.justify-center.gap-2 > div');

    await expect(steps).toHaveCount(2);
  });

  test('step 1 is active with label "Attivazione"', async ({ page }) => {
    await page.goto('/attivazione');

    await expect(page.getByText('Attivazione', { exact: true })).toBeVisible();
  });

  test('heading "Attiva il tuo account" is visible', async ({ page }) => {
    await page.goto('/attivazione');

    await expect(page.getByRole('heading', { name: /attiva il tuo account/i })).toBeVisible();
  });

  test('QR scan area is visible', async ({ page }) => {
    await page.goto('/attivazione');

    await expect(page.locator('.w-48.h-48')).toBeVisible();
  });

  test('QR instruction text is visible', async ({ page }) => {
    await page.goto('/attivazione');

    await expect(page.getByText('Inquadra il QR code con la fotocamera')).toBeVisible();
  });

  test('"Inserisci codice manualmente" link is visible', async ({ page }) => {
    await page.goto('/attivazione');

    await expect(page.getByText('Inserisci codice manualmente')).toBeVisible();
  });

  test('clicking "Inserisci codice manualmente" shows code input form', async ({ page }) => {
    await page.goto('/attivazione');

    await page.getByText('Inserisci codice manualmente').click();

    await expect(page.getByPlaceholder('Es. CZ-A1B2-C3D4-E5F6')).toBeVisible();
    await expect(page.getByRole('button', { name: /attiva$/i })).toBeVisible();
  });

  test('"Torna alla scansione QR" link goes back to scan view', async ({ page }) => {
    await page.goto('/attivazione');

    await page.getByText('Inserisci codice manualmente').click();
    await expect(page.getByPlaceholder('Es. CZ-A1B2-C3D4-E5F6')).toBeVisible();

    await page.getByText('Torna alla scansione QR').click();

    await expect(page.locator('.w-48.h-48')).toBeVisible();
    await expect(page.getByPlaceholder('Es. CZ-A1B2-C3D4-E5F6')).not.toBeVisible();
  });

  test('"Simula scansione QR" button is visible', async ({ page }) => {
    await page.goto('/attivazione');

    await expect(page.getByRole('button', { name: /simula scansione qr/i })).toBeVisible();
  });

  test('clicking "Simula scansione QR" advances to step 2', async ({ page }) => {
    await page.goto('/attivazione');

    await page.getByRole('button', { name: /simula scansione qr/i }).click();

    await expect(page.getByRole('heading', { name: /imposta la password/i })).toBeVisible();
  });
});
