import { test, expect } from '@playwright/test';

test.describe('staff immobili list page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/staff/immobili');
  });

  test('page loads with heading visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('heading', { name: 'Immobili' })).toBeVisible();
  });

  test('page shows total immobili count', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText(/\d+ immobili gestiti/)).toBeVisible();
  });

  test('seed building Condominio Roma 1 is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Condominio Roma 1')).toBeVisible();
  });

  test('seed building Condominio Verdi 5 is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Condominio Verdi 5')).toBeVisible();
  });

  test('seed building Condominio Dante 10 is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Condominio Dante 10')).toBeVisible();
  });

  test('building card shows address', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Via Roma 1')).toBeVisible();
  });

  test('building card shows units count', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('2 unita').first()).toBeVisible();
  });

  test('search bar is visible with correct placeholder', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByPlaceholder('Cerca per nome, indirizzo o citta...')).toBeVisible();
  });

  test('search filters building cards', async ({ page }) => {
    const main = page.getByRole('main');

    await main.getByPlaceholder('Cerca per nome, indirizzo o citta...').fill('Roma');

    await expect(main.getByText('Condominio Roma 1')).toBeVisible();
    await expect(main.getByText('Condominio Verdi 5')).toBeHidden();
  });

  test('search with no results shows empty state', async ({ page }) => {
    const main = page.getByRole('main');

    await main.getByPlaceholder('Cerca per nome, indirizzo o citta...').fill('ImmobileInesistente999');

    await expect(main.getByText('Nessun immobile trovato')).toBeVisible();
  });
});
