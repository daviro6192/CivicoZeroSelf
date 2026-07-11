import { test, expect } from '@playwright/test';

const CONDOMINO_1_ID = '00000000-0000-0000-0000-000000000301';

test.describe('condomini list page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/condomini');
  });

  test('page loads with heading visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Condomini' })).toBeVisible();
  });

  test('page shows total condomini count', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('2 condomini totali')).toBeVisible();
  });

  test('table shows seed condomino Mario Rossi', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Mario').first()).toBeVisible();
    await expect(main.getByText('Rossi').first()).toBeVisible();
  });

  test('table shows seed condomino Luigi Verdi', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Luigi Verdi')).toBeVisible();
  });

  test('table has all expected column headers', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('columnheader', { name: 'Condomino' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Immobile' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Millesimi' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Telefono' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Stato' })).toBeVisible();
  });

  test('table shows building name for condomino', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Condominio Roma 1')).toBeVisible();
  });

  test('table shows status badge', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Regolare').first()).toBeVisible();
  });

  test('search filters table results', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByPlaceholder('Cerca per nome, email...').fill('Mario');
    await expect(main.getByText('Mario').first()).toBeVisible();
    await expect(main.getByText('Luigi')).toBeHidden();
  });

  test('search with no results shows empty state', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByPlaceholder('Cerca per nome, email...').fill('NomeInesistente');
    await expect(main.getByText('Nessun condomino trovato')).toBeVisible();
  });

  test('clicking row navigates to condomino detail', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByText('Mario').first().click();
    await expect(page).toHaveURL(new RegExp(`/studio/condomini/${CONDOMINO_1_ID}`));
  });

  test('aggiungi condomino button navigates to create page', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('link', { name: 'Aggiungi Condomino' }).click();
    await expect(page).toHaveURL(/\/studio\/condomini\/nuovo/);
  });

  test('building filter combobox is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Tutti gli immobili')).toBeVisible();
  });
});
