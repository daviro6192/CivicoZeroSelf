import { test, expect } from '@playwright/test';

test.use({ storageState: 'e2e/.auth/msw-super-admin.json' });

test.describe('admin abbonamenti (msw)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/admin/abbonamenti');
  });

  test('page loads without errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    const response = await page.goto('/admin/abbonamenti');

    expect(response?.status()).toBeLessThan(400);
    expect(errors).toHaveLength(0);
  });

  test('stat cards are visible', async ({ page }) => {
    await expect(page.getByText('Abbonamenti Attivi')).toBeVisible();
    await expect(page.getByText('MRR')).toBeVisible();
    await expect(page.getByText('Pagamenti Falliti')).toBeVisible();
  });

  test('subscriptions tab is active by default', async ({ page }) => {
    await expect(page.getByText('Elenco Abbonamenti')).toBeVisible();
  });

  test('subscriptions table has correct headers', async ({ page }) => {
    const table = page.locator('table');
    await expect(table).toBeVisible();

    await expect(table.locator('thead th')).toHaveText(['Studio', 'Piano', 'Stato', 'Rinnovo', 'Importo']);
  });

  test('subscriptions table shows rows', async ({ page }) => {
    const rows = page.locator('table tbody tr');
    await expect(rows).toHaveCount(5);
  });

  test('subscription status badges render correctly', async ({ page }) => {
    const rows = page.locator('table tbody tr');

    const activeBadge = rows.nth(0).getByText('Attivo');
    await expect(activeBadge).toBeVisible();
    await expect(activeBadge).toHaveClass(/bg-emerald-50/);

    const trialBadge = rows.nth(3).getByText('In Prova');
    await expect(trialBadge).toBeVisible();
    await expect(trialBadge).toHaveClass(/bg-amber-50/);
  });

  test('free subscription shows Gratuito', async ({ page }) => {
    const moretti = page.locator('table tbody tr').nth(1);
    await expect(moretti.getByText('Gratuito')).toBeVisible();
  });

  test('payments tab shows payment table', async ({ page }) => {
    await page.getByRole('tab', { name: 'Pagamenti' }).click();

    await expect(page.getByText('Elenco Pagamenti')).toBeVisible();

    const table = page.locator('table');
    await expect(table.locator('thead th')).toHaveText(['Studio', 'Importo', 'Data', 'Stato', 'Fattura']);
  });

  test('payments table shows rows', async ({ page }) => {
    await page.getByRole('tab', { name: 'Pagamenti' }).click();

    const rows = page.locator('table tbody tr');
    await expect(rows).toHaveCount(6);
  });

  test('payment status badges render correctly', async ({ page }) => {
    await page.getByRole('tab', { name: 'Pagamenti' }).click();

    const rows = page.locator('table tbody tr');

    const completedBadge = rows.nth(0).getByText('Completato');
    await expect(completedBadge).toBeVisible();
    await expect(completedBadge).toHaveClass(/bg-emerald-50/);

    const failedBadge = rows.nth(2).getByText('Fallito');
    await expect(failedBadge).toBeVisible();
    await expect(failedBadge).toHaveClass(/bg-red-50/);
  });

  test('invoice buttons are visible in payments tab', async ({ page }) => {
    await page.getByRole('tab', { name: 'Pagamenti' }).click();

    await expect(page.getByText('INV-2026-0031')).toBeVisible();
    await expect(page.getByText('INV-2026-0033')).toBeVisible();
  });
});
