import { test, expect } from '@playwright/test';

const ASSEMBLY_1_ID = '00000000-0000-0000-0000-000000000901';

test.describe('assemblee list page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/assemblee');
  });

  test('page loads with heading visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Assemblee' })).toBeVisible();
  });

  test('page shows total assemblee count', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText(/1 assemblee totali/)).toBeVisible();
  });

  test('table shows seed assembly', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Assemblea ordinaria 2026')).toBeVisible();
  });

  test('table shows building name for seed assembly', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Condominio Roma 1')).toBeVisible();
  });

  test('table has all expected column headers', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('columnheader', { name: 'Titolo' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Immobile' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Tipo' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Data' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Partecipanti' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Stato' })).toBeVisible();
  });

  test('seed assembly shows ordinaria badge', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Ordinaria').first()).toBeVisible();
  });

  test('seed assembly shows bozza status badge', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Bozza')).toBeVisible();
  });

  test('search filters table results', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByPlaceholder('Cerca assemblea...').fill('ordinaria');
    await expect(main.getByText('Assemblea ordinaria 2026')).toBeVisible();
  });

  test('search with no results shows empty state', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByPlaceholder('Cerca assemblea...').fill('NomeInesistente');
    await expect(main.getByText('Nessuna assemblea trovata')).toBeVisible();
  });

  test('nuova assemblea button is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('link', { name: 'Nuova Assemblea' })).toBeVisible();
  });

  test('nuova assemblea button navigates to create page', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('link', { name: 'Nuova Assemblea' }).click();
    await expect(page).toHaveURL(/\/studio\/assemblee\/nuova/);
  });

  test('clicking row navigates to assembly detail', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByText('Assemblea ordinaria 2026').click();
    await expect(page).toHaveURL(new RegExp(`/studio/assemblee/${ASSEMBLY_1_ID}`));
  });
});
