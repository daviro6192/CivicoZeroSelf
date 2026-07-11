import { test, expect } from '@playwright/test';

test.use({ storageState: 'e2e/.auth/msw-super-admin.json' });

test.describe('admin piani (msw)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/admin/piani');
  });

  test('page loads without errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    const response = await page.goto('/admin/piani');

    expect(response?.status()).toBeLessThan(400);
    expect(errors).toHaveLength(0);
  });

  test('page heading is visible', async ({ page }) => {
    await expect(page.getByText('Gestione Piani')).toBeVisible();
  });

  test('nuovo piano button is visible', async ({ page }) => {
    await expect(page.getByRole('button', { name: /Nuovo Piano/ })).toBeVisible();
  });

  test('plans table has correct headers', async ({ page }) => {
    const table = page.locator('table');
    await expect(table).toBeVisible();

    await expect(table.locator('thead th')).toHaveText([
      'Nome',
      'Prezzo',
      'Pubblico',
      'Max Immobili',
      'Max Sessioni',
      'Storage',
      'AI',
      'Quote AI',
      'Azioni',
    ]);
  });

  test('plans table shows rows', async ({ page }) => {
    const rows = page.locator('table tbody tr');
    const count = await rows.count();
    expect(count).toBeGreaterThan(0);
  });

  test('plan with ai shows attivo badge', async ({ page }) => {
    const badge = page.locator('table').getByText('Attivo', { exact: true }).first();
    await expect(badge).toBeVisible();
    await expect(badge).toHaveClass(/bg-emerald-50/);
  });

  test('plan without ai shows disattivo badge', async ({ page }) => {
    await expect(page.locator('table').getByText('Disattivo').first()).toBeVisible();
  });

  test('free plan shows Gratuito price', async ({ page }) => {
    await expect(page.locator('table').getByText('Gratuito')).toBeVisible();
  });

  test('nuovo piano dialog opens', async ({ page }) => {
    await page.getByRole('button', { name: /Nuovo Piano/ }).click();

    await expect(page.getByText('Crea / Modifica Piano')).toBeVisible();
    await expect(page.getByLabel('Nome Piano')).toBeVisible();
    await expect(page.getByLabel('Prezzo')).toBeVisible();
    await expect(page.getByLabel('Max Immobili')).toBeVisible();
  });

  test('nuovo piano dialog can be cancelled', async ({ page }) => {
    await page.getByRole('button', { name: /Nuovo Piano/ }).click();
    await page.getByRole('button', { name: 'Annulla' }).click();

    await expect(page.getByText('Crea / Modifica Piano')).not.toBeVisible();
  });

  test('edit button opens dialog', async ({ page }) => {
    const editButtons = page.locator('table tbody tr').first().getByRole('button');
    await editButtons.first().click();

    await expect(page.getByText('Crea / Modifica Piano')).toBeVisible();
  });

  test('delete button opens confirmation dialog', async ({ page }) => {
    const row = page.locator('table tbody tr').first();
    const deleteButton = row.getByRole('button').nth(1);
    await deleteButton.click();

    await expect(page.getByText('Conferma Eliminazione')).toBeVisible();
    await expect(page.getByText('Sei sicuro di voler eliminare questo piano?')).toBeVisible();
  });

  test('delete dialog can be cancelled', async ({ page }) => {
    const row = page.locator('table tbody tr').first();
    const deleteButton = row.getByRole('button').nth(1);
    await deleteButton.click();

    await page.getByRole('button', { name: 'Annulla' }).click();

    await expect(page.getByText('Conferma Eliminazione')).not.toBeVisible();
  });
});
