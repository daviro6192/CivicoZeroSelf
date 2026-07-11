import { test, expect } from '@playwright/test';

test.describe('connect fornitori list page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/connect/fornitori');
  });

  test('page loads with status 200', async ({ page }) => {
    const response = await page.goto('/connect/fornitori');

    expect(response?.status()).toBe(200);
  });

  test('page title is visible', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Fornitori Accreditati' })).toBeVisible();
  });

  test('page shows supplier count', async ({ page }) => {
    await expect(page.getByText(/fornitori/)).toBeVisible();
  });

  test('search bar is visible', async ({ page }) => {
    await expect(page.getByPlaceholder('Cerca fornitore...')).toBeVisible();
  });

  test('first supplier company name is visible', async ({ page }) => {
    await expect(page.getByText('Idraulica Pronto Intervento')).toBeVisible();
  });

  test('second supplier company name is visible', async ({ page }) => {
    await expect(page.getByText('Elettricista 24h')).toBeVisible();
  });

  test('supplier shows category badge', async ({ page }) => {
    await expect(page.getByText('idraulica', { exact: true })).toBeVisible();
  });

  test('supplier shows contact name', async ({ page }) => {
    await expect(page.getByText('Giuseppe Bianchi')).toBeVisible();
  });

  test('search filters suppliers', async ({ page }) => {
    await page.getByPlaceholder('Cerca fornitore...').fill('Idraulica');

    await expect(page.getByText('Idraulica Pronto Intervento')).toBeVisible();
    await expect(page.getByText('Elettricista 24h')).not.toBeVisible();
  });

  test('search with no results shows empty state', async ({ page }) => {
    await page.getByPlaceholder('Cerca fornitore...').fill('inesistente');

    await expect(page.getByText('Nessun fornitore accreditato')).toBeVisible();
  });
});
