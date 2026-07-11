import { test, expect } from '@playwright/test';

const DOCUMENT_1_ID = '00000000-0000-0000-0000-000000001001';

test.describe('documenti list page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/documenti');
  });

  test('page loads with heading visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Documenti' })).toBeVisible();
  });

  test('page shows total documents count', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText(/\d+ documenti totali/)).toBeVisible();
  });

  test('table has all expected column headers', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('columnheader', { name: 'Nome' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Categoria' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Dimensione' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Immobile' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Data' })).toBeVisible();
  });

  test('table shows seed document', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Verbale assemblea 2025')).toBeVisible();
  });

  test('table shows category badge for seed document', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('verbale').first()).toBeVisible();
  });

  test('search bar is visible with correct placeholder', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByPlaceholder('Cerca documento...')).toBeVisible();
  });

  test('search filters table results', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByPlaceholder('Cerca documento...').fill('Verbale');
    await expect(main.getByText('Verbale assemblea 2025')).toBeVisible();
  });

  test('search with no results shows empty state', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByPlaceholder('Cerca documento...').fill('DocumentoInesistente999');
    await expect(main.getByText('Nessun documento trovato')).toBeVisible();
  });

  test('category filter combobox is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Tutte le categorie')).toBeVisible();
  });

  test('building filter combobox is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Tutti gli immobili')).toBeVisible();
  });

  test('carica documento button is visible and links correctly', async ({ page }) => {
    const main = page.getByRole('main');
    const link = main.getByRole('link', { name: 'Carica Documento' });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', '/studio/documenti/upload');
  });

  test('clicking row navigates to document detail', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByText('Verbale assemblea 2025').click();
    await expect(page).toHaveURL(new RegExp(`/studio/documenti/${DOCUMENT_1_ID}`));
  });
});
