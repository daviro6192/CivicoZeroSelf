import { test, expect } from '@playwright/test';

test.use({ storageState: 'e2e/.auth/msw-super-admin.json' });

test.describe('admin amministratori (msw)', () => {
  test('page loads in msw mode without network errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    const response = await page.goto('/admin/amministratori');

    expect(response?.status()).toBeLessThan(400);
    await expect(page.getByText('Elenco Studi')).toBeVisible();
    expect(errors).toHaveLength(0);
  });

  test('table shows mock data', async ({ page }) => {
    await page.goto('/admin/amministratori');

    const table = page.locator('table');
    await expect(table).toBeVisible();

    await expect(table.locator('thead th')).toHaveText([
      'Nome Studio',
      'Amministratore',
      'Piano',
      'Immobili',
      'Stato',
      'Azioni',
    ]);

    const rows = table.locator('tbody tr');
    await expect(rows).toHaveCount(3);

    await expect(rows.nth(0).locator('td').first()).toContainText('Studio Bianchi Amministrazioni');
    await expect(rows.nth(1).locator('td').first()).toContainText('Moretti Gestioni Immobiliari');
    await expect(rows.nth(2).locator('td').first()).toContainText('Colombo & Associati');
  });

  test('plan badge renders correctly', async ({ page }) => {
    await page.goto('/admin/amministratori');

    const rows = page.locator('table tbody tr');

    const proBadge = rows.nth(0).getByText('Pro', { exact: true });
    await expect(proBadge).toBeVisible();
    await expect(proBadge).toHaveClass(/bg-emerald-50/);

    const freemiumBadge = rows.nth(1).getByText('Freemium', { exact: true });
    await expect(freemiumBadge).toBeVisible();
    await expect(freemiumBadge).toHaveClass(/bg-muted/);
  });

  test('status badge renders correctly', async ({ page }) => {
    await page.goto('/admin/amministratori');

    const rows = page.locator('table tbody tr');

    const activeBadge = rows.nth(0).getByText('Attivo');
    await expect(activeBadge).toBeVisible();
    await expect(activeBadge).toHaveClass(/bg-emerald-50/);
  });

  test('actions dropdown opens', async ({ page }) => {
    await page.goto('/admin/amministratori');

    const firstRow = page.locator('table tbody tr').first();
    await firstRow.getByRole('button').click();

    await expect(page.getByRole('menuitem', { name: 'Visualizza Dettaglio' })).toBeVisible();
    await expect(page.getByRole('menuitem', { name: 'Impersona' })).toBeVisible();
    await expect(page.getByRole('menuitem', { name: 'Reset Password' })).toBeVisible();
  });

  test('impersonate action does not crash', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/admin/amministratori');

    const firstRow = page.locator('table tbody tr').first();
    await firstRow.getByRole('button').click();
    await page.getByRole('menuitem', { name: 'Impersona' }).click();

    await expect(page.getByText('Elenco Studi')).toBeVisible();
    expect(errors).toHaveLength(0);
  });
});
