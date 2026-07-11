import { test, expect } from '@playwright/test';

const SUPPLIER_1_ID = '00000000-0000-0000-0000-000000000401';

test.describe('fornitori list page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/fornitori');
  });

  test('page loads with heading visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Fornitori' })).toBeVisible();
  });

  test('page shows total suppliers count', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText(/\d+ fornitori registrati/)).toBeVisible();
  });

  test('table has all expected column headers', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('columnheader', { name: 'Azienda' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Referente' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Categoria' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Telefono' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Rating' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Lavori' })).toBeVisible();
  });

  test('table shows seed supplier Idraulica Pronto Intervento', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Idraulica Pronto Intervento')).toBeVisible();
  });

  test('table shows seed supplier Elettricista 24h', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Elettricista 24h')).toBeVisible();
  });

  test('table shows category badge for seed supplier', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('idraulica').first()).toBeVisible();
  });

  test('search bar is visible with correct placeholder', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByPlaceholder('Cerca fornitore...')).toBeVisible();
  });

  test('search filters table results', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByPlaceholder('Cerca fornitore...').fill('Idraulica');
    await expect(main.getByText('Idraulica Pronto Intervento')).toBeVisible({ timeout: 15_000 });
    await expect(main.getByText('Elettricista 24h')).toBeHidden();
  });

  test('search with no results shows empty state', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByPlaceholder('Cerca fornitore...').fill('FornitoreInesistente999');
    await expect(main.getByText('Nessun fornitore trovato')).toBeVisible();
  });

  test('category filter combobox is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Tutte le categorie')).toBeVisible();
  });

  test('nuovo fornitore button is visible and links correctly', async ({ page }) => {
    const main = page.getByRole('main');
    const link = main.getByRole('link', { name: 'Nuovo Fornitore' });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', '/studio/fornitori/nuovo');
  });

  test('clicking row navigates to supplier detail', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByText('Idraulica Pronto Intervento').click();
    await expect(page).toHaveURL(new RegExp(`/studio/fornitori/${SUPPLIER_1_ID}`));
  });
});
