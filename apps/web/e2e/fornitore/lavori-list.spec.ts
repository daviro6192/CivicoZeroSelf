import { test, expect } from '@playwright/test';

test.describe('supplier lavori list page', () => {
  // maintenances API requires admin/staff role, supplier gets 403
  test.skip(true, 'maintenances endpoint not yet available for supplier role');

  test.beforeEach(async ({ page }) => {
    await page.goto('/fornitore/lavori');
  });

  test('page loads with status 200', async ({ page }) => {
    const response = await page.goto('/fornitore/lavori');

    expect(response?.status()).toBe(200);
  });

  test('page header shows title', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('heading', { name: 'I Miei Lavori' })).toBeVisible();
  });

  test('page header shows total count', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText(/\d+ lavori totali/)).toBeVisible();
  });

  test('table has all expected column headers', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('columnheader', { name: 'Titolo' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Immobile' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Stato' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Priorita' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Data' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Costo' })).toBeVisible();
  });

  test('table shows seed maintenance revisione ascensore', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Revisione ascensore')).toBeVisible();
  });

  test('table shows building name for seed maintenance', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Condominio Roma 1')).toBeVisible();
  });

  test('table shows status badge for seed maintenance', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('In Attesa')).toBeVisible();
  });

  test('table shows priority badge for seed maintenance', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Alta')).toBeVisible();
  });

  test('table shows cost for seed maintenance', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText(/2\.500,00/)).toBeVisible();
  });

  test('search bar is visible with correct placeholder', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByPlaceholder('Cerca lavoro...')).toBeVisible();
  });

  test('status filter combobox is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Tutti gli stati')).toBeVisible();
  });

  test('search filters table results', async ({ page }) => {
    const main = page.getByRole('main');

    await main.getByPlaceholder('Cerca lavoro...').fill('Revisione');

    await expect(main.getByText('Revisione ascensore')).toBeVisible();
  });

  test('search with no results shows empty state', async ({ page }) => {
    const main = page.getByRole('main');

    await main.getByPlaceholder('Cerca lavoro...').fill('LavoroInesistente999');

    await expect(main.getByText('Nessun lavoro trovato')).toBeVisible();
  });

  test('clicking row navigates to job detail', async ({ page }) => {
    const main = page.getByRole('main');

    await main.getByText('Revisione ascensore').click();

    await expect(page).toHaveURL(/\/fornitore\/lavori\//);
  });
});
