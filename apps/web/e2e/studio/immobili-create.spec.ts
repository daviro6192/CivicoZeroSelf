import { test, expect } from '@playwright/test';

test.describe('immobili create page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/immobili/nuovo');
  });

  test('page loads with heading', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Nuovo Immobile' })).toBeVisible();
  });

  test('breadcrumb shows Immobili link', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('link', { name: 'Immobili' })).toBeVisible();
  });

  test('anagrafica section is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Anagrafica')).toBeVisible();
  });

  test('caratteristiche section is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Caratteristiche')).toBeVisible();
  });

  test('required fields are present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByLabel('Nome Condominio')).toBeVisible();
    await expect(main.getByLabel('Indirizzo')).toBeVisible();
    await expect(main.getByLabel('Citta')).toBeVisible();
  });

  test('optional fields are present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByLabel('CAP')).toBeVisible();
    await expect(main.getByLabel('Codice Fiscale Condominio')).toBeVisible();
    await expect(main.getByLabel('IBAN')).toBeVisible();
    await expect(main.getByLabel('Numero Piani')).toBeVisible();
    await expect(main.getByLabel('Numero Unita')).toBeVisible();
    await expect(main.getByLabel('Anno Costruzione')).toBeVisible();
  });

  test('submit and cancel buttons are visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Crea Immobile' })).toBeVisible();
    await expect(main.getByRole('button', { name: 'Annulla' })).toBeVisible();
  });

  test('cancel button navigates back to list', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('button', { name: 'Annulla' }).click();
    await expect(page).toHaveURL(/\/studio\/immobili$/);
  });

  test('elevator selector is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Ascensore')).toBeVisible();
  });

  test('heating selector is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Riscaldamento')).toBeVisible();
  });
});
