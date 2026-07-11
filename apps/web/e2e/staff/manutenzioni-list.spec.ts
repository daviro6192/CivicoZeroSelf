import { test, expect } from '@playwright/test';

test.describe('staff manutenzioni list page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/staff/manutenzioni');
  });

  test('page loads with heading visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('heading', { name: 'Manutenzioni' })).toBeVisible();
  });

  test('page shows total manutenzioni count', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText(/\d+ manutenzioni totali/)).toBeVisible();
  });

  test('table has all expected column headers', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('columnheader', { name: 'Titolo' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Immobile' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Fornitore' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Categoria' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Priorita' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Stato' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Data' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Costo' })).toBeVisible();
  });

  test('table shows seed maintenance title', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Revisione ascensore')).toBeVisible();
  });

  test('table shows building name for seed maintenance', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('cell', { name: 'Condominio Roma 1' })).toBeVisible();
  });

  test('table shows priority badge for seed maintenance', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Alta')).toBeVisible();
  });

  test('table shows status badge for seed maintenance', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('In Attesa')).toBeVisible();
  });

  test('table shows cost for seed maintenance', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText(/2[.]?500,00/)).toBeVisible();
  });

  test('search bar is visible with correct placeholder', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByPlaceholder('Cerca manutenzione...')).toBeVisible();
  });

  test('search filters table results', async ({ page }) => {
    const main = page.getByRole('main');

    await main.getByPlaceholder('Cerca manutenzione...').fill('Revisione');

    await expect(main.getByText('Revisione ascensore')).toBeVisible();
  });

  test('search with no results shows empty state', async ({ page }) => {
    const main = page.getByRole('main');

    await main.getByPlaceholder('Cerca manutenzione...').fill('ManutenzioneInesistente999');

    await expect(main.getByText('Nessuna manutenzione trovata')).toBeVisible();
  });

  test('status filter combobox is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Tutti gli stati')).toBeVisible();
  });
});
