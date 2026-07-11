import { test, expect } from '@playwright/test';

const BUILDING_1_ID = '00000000-0000-0000-0000-000000000101';

test.describe('immobili list page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/immobili');
  });

  test('page loads with heading visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Immobili' })).toBeVisible();
  });

  test('page shows total immobili count', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('3 immobili gestiti')).toBeVisible();
  });

  test('table shows seed building Condominio Roma 1', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Condominio Roma 1')).toBeVisible();
  });

  test('table shows seed building Condominio Verdi 5', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Condominio Verdi 5')).toBeVisible();
  });

  test('table shows seed building Condominio Dante 10', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Condominio Dante 10')).toBeVisible();
  });

  test('table has all expected column headers', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('columnheader', { name: 'Nome' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Indirizzo' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Citta' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Unita' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Saldo' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Morosita' })).toBeVisible();
  });

  test('search filters table results', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByPlaceholder('Cerca per nome, indirizzo o citta...').fill('Roma');
    await expect(main.getByText('Condominio Roma 1')).toBeVisible();
    await expect(main.getByText('Condominio Verdi 5')).toBeHidden();
  });

  test('search with no results shows empty state', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByPlaceholder('Cerca per nome, indirizzo o citta...').fill('NomeInesistente');
    await expect(main.getByText('Nessun immobile trovato')).toBeVisible();
  });

  test('clicking row navigates to building detail', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByText('Condominio Roma 1').click();
    await expect(page).toHaveURL(new RegExp(`/studio/immobili/${BUILDING_1_ID}`));
  });

  test('nuovo immobile button navigates to create page', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('link', { name: 'Nuovo Immobile' }).click();
    await expect(page).toHaveURL(/\/studio\/immobili\/nuovo/);
  });
});
