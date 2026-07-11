import { test, expect } from '@playwright/test';

const DOCUMENT_1_ID = '00000000-0000-0000-0000-000000001001';

test.describe('documenti detail page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`/studio/documenti/${DOCUMENT_1_ID}`);
  });

  test('page loads with document name as heading', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Verbale assemblea 2025' })).toBeVisible();
  });

  test('breadcrumb shows Documenti link', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('link', { name: 'Documenti' })).toBeVisible();
  });

  test('info card shows Informazioni title', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Informazioni')).toBeVisible();
  });

  test('info card shows category badge', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('verbale').first()).toBeVisible();
  });

  test('info card shows Categoria label', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Categoria')).toBeVisible();
  });

  test('info card shows Tipo label', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Tipo').first()).toBeVisible();
  });

  test('info card shows Dimensione label', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Dimensione')).toBeVisible();
  });

  test('info card shows Immobile label', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Immobile').first()).toBeVisible();
  });

  test('info card shows Caricato da label', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Caricato da')).toBeVisible();
  });

  test('info card shows Data caricamento label', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Data caricamento')).toBeVisible();
  });

  test('notes card is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Note e tag')).toBeVisible();
  });

  test('download button is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Scarica' })).toBeVisible();
  });

  test('delete button is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Elimina' })).toBeVisible();
  });
});
