import { test, expect } from '@playwright/test';

test.use({ storageState: 'e2e/.auth/msw-super-admin.json' });

test.describe('admin ai-settings (msw)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/admin/ai-settings');
  });

  test('page loads without errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    const response = await page.goto('/admin/ai-settings');

    expect(response?.status()).toBeLessThan(400);
    expect(errors).toHaveLength(0);
  });

  test('stat cards are visible', async ({ page }) => {
    await expect(page.getByText('Operazioni Totali')).toBeVisible();
    await expect(page.getByText('Token Consumati')).toBeVisible();
    await expect(page.getByText('Studi con AI')).toBeVisible();
  });

  test('usage table is visible', async ({ page }) => {
    await expect(page.getByText('Utilizzo AI per Studio')).toBeVisible();
  });

  test('usage table has correct headers', async ({ page }) => {
    const table = page.locator('table');
    await expect(table).toBeVisible();

    await expect(table.locator('thead th')).toHaveText([
      'Studio',
      'Piano',
      'Operazioni Usate',
      'Quota',
      'Token Consumati',
      'Utilizzo',
      'Azioni',
    ]);
  });

  test('usage table shows rows', async ({ page }) => {
    const rows = page.locator('table tbody tr');
    await expect(rows).toHaveCount(3);
  });

  test('usage table shows known studios', async ({ page }) => {
    await expect(page.locator('table').getByText('Studio Bianchi Amministrazioni')).toBeVisible();
    await expect(page.locator('table').getByText('Moretti Gestioni Immobiliari')).toBeVisible();
    await expect(page.locator('table').getByText('Colombo & Associati')).toBeVisible();
  });

  test('usage percentage badges render', async ({ page }) => {
    const rows = page.locator('table tbody tr');

    const bianchiUsage = rows.nth(0).getByText('44%');
    await expect(bianchiUsage).toBeVisible();
    await expect(bianchiUsage).toHaveClass(/bg-emerald-50/);

    const colomboUsage = rows.nth(2).getByText('82%');
    await expect(colomboUsage).toBeVisible();
    await expect(colomboUsage).toHaveClass(/bg-amber-50/);
  });

  test('freemium studio shows N/A usage', async ({ page }) => {
    const morettiRow = page.locator('table tbody tr').nth(1);
    await expect(morettiRow.getByText('N/A')).toBeVisible();
  });

  test('override quota button is enabled for pro studios', async ({ page }) => {
    const bianchiRow = page.locator('table tbody tr').nth(0);
    const overrideBtn = bianchiRow.getByRole('button', { name: /Override Quota/ });
    await expect(overrideBtn).toBeEnabled();
  });

  test('override quota button is disabled for freemium studios', async ({ page }) => {
    const morettiRow = page.locator('table tbody tr').nth(1);
    const overrideBtn = morettiRow.getByRole('button', { name: /Override Quota/ });
    await expect(overrideBtn).toBeDisabled();
  });

  test('override dialog opens', async ({ page }) => {
    const bianchiRow = page.locator('table tbody tr').nth(0);
    await bianchiRow.getByRole('button', { name: /Override Quota/ }).click();

    await expect(page.getByText('Override Quota AI')).toBeVisible();
    await expect(page.getByLabel('Nuova Quota Operazioni')).toBeVisible();
  });

  test('override dialog can be cancelled', async ({ page }) => {
    const bianchiRow = page.locator('table tbody tr').nth(0);
    await bianchiRow.getByRole('button', { name: /Override Quota/ }).click();

    await page.getByRole('button', { name: 'Annulla' }).click();

    await expect(page.getByText('Override Quota AI')).not.toBeVisible();
  });

  test('month filter is visible', async ({ page }) => {
    await expect(page.locator('select')).toBeVisible();
  });
});
