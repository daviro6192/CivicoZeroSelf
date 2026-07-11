import { test, expect } from '@playwright/test';

test.describe('morosita list page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/morosita');
  });

  test('page loads with heading visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Morosita' })).toBeVisible();
  });

  test('page shows total delinquencies count', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText(/\d+ morosita totali/)).toBeVisible();
  });

  test('stat cards are visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Totale Morosita')).toBeVisible();
    await expect(main.getByText('Condomini Morosi')).toBeVisible();
    await expect(main.getByText('Casi Critici')).toBeVisible();
  });

  test('elenco morosita card is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Elenco Morosita')).toBeVisible();
  });

  test('table has all expected column headers', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('columnheader', { name: 'Condomino' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Immobile' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Importo' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Mesi Ritardo' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Stato' })).toBeVisible();
  });

  test('search bar is visible with correct placeholder', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByPlaceholder('Cerca condomino...')).toBeVisible();
  });

  test('status filter combobox is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Tutti gli stati')).toBeVisible();
  });

  test('building filter combobox is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Tutti gli immobili')).toBeVisible();
  });

  test.skip('table shows seed delinquent condomino names', () => {
    // no delinquency records in e2e seed
  });

  test.skip('table shows building names', () => {
    // no delinquency records in e2e seed
  });

  test.skip('table shows status badges', () => {
    // no delinquency records in e2e seed
  });

  test.skip('search filters table results', () => {
    // no delinquency records in e2e seed
  });

  test.skip('search with no results shows empty table', () => {
    // no delinquency records in e2e seed
  });

  test.skip('morosita per immobile chart card is visible', () => {
    // no delinquency records in e2e seed
  });

  test.skip('clicking row navigates to delinquency detail', () => {
    // no delinquency records in e2e seed
  });
});
