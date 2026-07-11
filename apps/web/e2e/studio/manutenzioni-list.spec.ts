import { test, expect } from '@playwright/test';

const MAINTENANCE_1_ID = '00000000-0000-0000-0000-000000000801';

test.describe('manutenzioni list page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/manutenzioni');
  });

  test('page loads with heading visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Manutenzioni' })).toBeVisible();
  });

  test('page shows description text', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Gestione interventi di manutenzione')).toBeVisible();
  });

  test('table has all expected column headers', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('columnheader', { name: 'Titolo' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Immobile' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Fornitore' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Stato' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Priorita' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Data' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Costo' })).toBeVisible();
  });

  test('table shows seed maintenance title', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Revisione ascensore')).toBeVisible();
  });

  test('table shows priority badge for seed maintenance', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('alta')).toBeVisible();
  });

  test('table shows status badge for seed maintenance', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('In Attesa')).toBeVisible();
  });

  test('table shows cost for seed maintenance', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText(/2[\.\s]?500/)).toBeVisible();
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

  test('building filter combobox is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Tutti gli immobili')).toBeVisible();
  });

  test('nuova manutenzione button is visible and links correctly', async ({ page }) => {
    const main = page.getByRole('main');
    const link = main.getByRole('link', { name: 'Nuova Manutenzione' });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', '/studio/manutenzioni/nuova');
  });

  test('clicking row navigates to maintenance detail', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByText('Revisione ascensore').click();
    await expect(page).toHaveURL(new RegExp(`/studio/manutenzioni/${MAINTENANCE_1_ID}`));
  });
});
