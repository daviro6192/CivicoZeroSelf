import { test, expect } from '@playwright/test';
import { resetDatabase } from '../helpers/db';

const BUILDING_1_ID = '00000000-0000-0000-0000-000000000101';

test.describe('immobili edit page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`/studio/immobili/${BUILDING_1_ID}/modifica`);
  });

  test('page loads with heading', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Modifica Immobile' })).toBeVisible();
  });

  test('breadcrumb shows navigation chain', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('link', { name: 'Immobili' })).toBeVisible();
    await expect(main.getByRole('heading', { name: 'Modifica Immobile' })).toBeVisible();
  });

  test('form is pre-filled with building name', async ({ page }) => {
    const main = page.getByRole('main');
    const nameInput = main.getByLabel('Nome Condominio');
    await expect(nameInput).toHaveValue('Condominio Roma 1');
  });

  test('form is pre-filled with address', async ({ page }) => {
    const main = page.getByRole('main');
    const addressInput = main.getByLabel('Indirizzo');
    await expect(addressInput).toHaveValue('Via Roma 1');
  });

  test('form is pre-filled with city', async ({ page }) => {
    const main = page.getByRole('main');
    const cityInput = main.getByLabel('Citta');
    await expect(cityInput).toHaveValue('Milano');
  });

  test('form is pre-filled with cap', async ({ page }) => {
    const main = page.getByRole('main');
    const capInput = main.getByLabel('CAP');
    await expect(capInput).toHaveValue('20100');
  });

  test('save button is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Salva Modifiche' })).toBeVisible();
  });

  test('cancel button is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Annulla' })).toBeVisible();
  });

  test('cancel button navigates back to detail', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('button', { name: 'Annulla' }).click();
    await expect(page).toHaveURL(new RegExp(`/studio/immobili/${BUILDING_1_ID}$`));
  });
});

test.describe.configure({ mode: 'serial' });

test.describe('immobili delete', () => {
  test.beforeAll(() => {
    resetDatabase();
  });

  test('clicking delete shows browser confirm dialog', async ({ page }) => {
    await page.goto(`/studio/immobili/${BUILDING_1_ID}`);
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Condominio Roma 1', level: 1 })).toBeVisible();

    page.once('dialog', (dialog) => {
      expect(dialog.type()).toBe('confirm');
      expect(dialog.message()).toContain('eliminare');
      void dialog.dismiss();
    });

    await main.getByRole('button', { name: 'Elimina' }).click();
  });

  test('dismissing confirm dialog does not delete building', async ({ page }) => {
    await page.goto(`/studio/immobili/${BUILDING_1_ID}`);
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Condominio Roma 1', level: 1 })).toBeVisible();

    page.once('dialog', (dialog) => {
      void dialog.dismiss();
    });

    await main.getByRole('button', { name: 'Elimina' }).click();

    await expect(main.getByRole('heading', { name: 'Condominio Roma 1', level: 1 })).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`/studio/immobili/${BUILDING_1_ID}`));
  });

  test('accepting confirm dialog deletes building and redirects to list', async ({ page }) => {
    await page.goto(`/studio/immobili/${BUILDING_1_ID}`);
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Condominio Roma 1', level: 1 })).toBeVisible();

    page.once('dialog', (dialog) => {
      void dialog.accept();
    });

    await main.getByRole('button', { name: 'Elimina' }).click();

    await expect(page).toHaveURL(/\/studio\/immobili$/, { timeout: 10_000 });
  });

  test.afterAll(() => {
    resetDatabase();
  });
});
