import { test, expect } from '@playwright/test';

test.use({ storageState: 'e2e/.auth/msw-super-admin.json' });

test.describe('admin code (msw)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/admin/code');
  });

  test('page loads without errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    const response = await page.goto('/admin/code');

    expect(response?.status()).toBeLessThan(400);
    expect(errors).toHaveLength(0);
  });

  test('page heading is visible', async ({ page }) => {
    await expect(page.getByText('Dashboard Code')).toBeVisible();
  });

  test('email queue section is visible', async ({ page }) => {
    await expect(page.getByText('Coda Email')).toBeVisible();
  });

  test('ai queue section is visible', async ({ page }) => {
    await expect(page.getByText('Coda AI')).toBeVisible();
  });

  test('email queue stat cards are visible', async ({ page }) => {
    const emailSection = page
      .locator('div')
      .filter({ hasText: /^Coda Email/ })
      .first()
      .locator('..');

    await expect(emailSection.getByText('In Coda')).toBeVisible();
    await expect(emailSection.getByText('In Elaborazione')).toBeVisible();
    await expect(emailSection.getByText('Completati')).toBeVisible();
    await expect(emailSection.getByText('Falliti')).toBeVisible();
    await expect(emailSection.getByText('Dead Letter')).toBeVisible();
  });

  test('email queue job table is visible', async ({ page }) => {
    const emailJobTable = page.locator('table').first();
    await expect(emailJobTable).toBeVisible();

    await expect(emailJobTable.locator('thead th')).toHaveText(['Job', 'Stato', 'Creato', 'Durata']);
  });

  test('email queue shows job entries', async ({ page }) => {
    const emailJobTable = page.locator('table').first();
    const rows = emailJobTable.locator('tbody tr');
    await expect(rows).toHaveCount(5);
  });

  test('email job status badges render', async ({ page }) => {
    const emailJobTable = page.locator('table').first();

    const processingBadge = emailJobTable.getByText('In Elaborazione');
    await expect(processingBadge).toBeVisible();
    await expect(processingBadge).toHaveClass(/bg-blue-50/);

    const failedBadge = emailJobTable.getByText('Fallito');
    await expect(failedBadge).toBeVisible();
    await expect(failedBadge).toHaveClass(/bg-red-50/);
  });

  test('ai queue job table is visible', async ({ page }) => {
    const aiJobTable = page.locator('table').nth(1);
    await expect(aiJobTable).toBeVisible();

    await expect(aiJobTable.locator('thead th')).toHaveText(['Job', 'Stato', 'Creato', 'Durata']);
  });

  test('ai queue shows job entries', async ({ page }) => {
    const aiJobTable = page.locator('table').nth(1);
    const rows = aiJobTable.locator('tbody tr');
    await expect(rows).toHaveCount(4);
  });

  test('known email jobs are visible', async ({ page }) => {
    await expect(page.getByText('Comunicazione rata Q1 - Condominio Via Roma 15')).toBeVisible();
    await expect(page.getByText('Convocazione assemblea - Palazzo Vittoria')).toBeVisible();
  });

  test('known ai jobs are visible', async ({ page }) => {
    await expect(page.getByText('Analisi documento - Bilancio 2025')).toBeVisible();
    await expect(page.getByText('Parsing estratto conto - Marzo 2026')).toBeVisible();
  });
});
