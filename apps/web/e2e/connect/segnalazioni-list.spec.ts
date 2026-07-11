import { test, expect } from '@playwright/test';

test.describe('connect segnalazioni list page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/connect/segnalazioni');
  });

  test('page loads with status 200', async ({ page }) => {
    const response = await page.goto('/connect/segnalazioni');

    expect(response?.status()).toBe(200);
  });

  test('page title is visible', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Segnalazioni' })).toBeVisible();
  });

  test('page description is visible', async ({ page }) => {
    await expect(page.getByText('Le tue segnalazioni al condominio')).toBeVisible();
  });

  test('empty state is shown when user has no tickets', async ({ page }) => {
    await expect(page.getByText('Nessuna segnalazione', { exact: true })).toBeVisible();
  });

  test('empty state shows helper text', async ({ page }) => {
    await expect(page.getByText('Non hai ancora aperto nessuna segnalazione.')).toBeVisible();
  });

  test('new ticket FAB button is visible', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'Nuova Segnalazione' })).toBeVisible();
  });

  test('new ticket FAB navigates to creation page', async ({ page }) => {
    await page.getByRole('link', { name: 'Nuova Segnalazione' }).click();

    await page.waitForURL('**/connect/segnalazioni/nuova');
    await expect(page.getByRole('heading', { name: 'Nuova Segnalazione' })).toBeVisible();
  });
});
