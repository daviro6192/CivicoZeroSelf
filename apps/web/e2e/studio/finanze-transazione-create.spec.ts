import { test, expect } from '@playwright/test';

test.describe('finanze create transaction', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/finanze/nuova-transazione');
  });

  test('page loads with heading', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Nuova Transazione' })).toBeVisible();
  });

  test('breadcrumb shows finanze link', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('link', { name: 'Finanze' })).toBeVisible();
  });

  test('form card title is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Dettagli Transazione')).toBeVisible();
  });

  test('date field is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.locator('input[type="date"]')).toBeVisible();
  });

  test('description field is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByPlaceholder('Es. Pulizia scale marzo 2026')).toBeVisible();
  });

  test('amount field is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByPlaceholder('250.00')).toBeVisible();
  });

  test('building selector is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Immobile').first()).toBeVisible();
    await expect(main.getByText('Seleziona immobile')).toBeVisible();
  });

  test('type selector is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Tipo', { exact: true }).first()).toBeVisible();
  });

  test('category field is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByPlaceholder('Es. pulizie, idraulica')).toBeVisible();
  });

  test('origin selector is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Origine').first()).toBeVisible();
  });

  test('vat fields section is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Dati IVA (opzionali)')).toBeVisible();
  });

  test('submit and cancel buttons are visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Crea Transazione' })).toBeVisible();
    await expect(main.getByRole('button', { name: 'Annulla' })).toBeVisible();
  });

  test('cancel button navigates back to finanze', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('button', { name: 'Annulla' }).click();
    await expect(page).toHaveURL(/\/studio\/finanze$/);
  });

  test('fill and submit valid transaction', async ({ page }) => {
    const main = page.getByRole('main');
    await main.locator('input[type="date"]').fill('2026-04-12');

    await main.getByText('Seleziona immobile').click();
    await page.getByText('Condominio Roma 1').click();

    await main.getByPlaceholder('Es. Pulizia scale marzo 2026').fill('Test e2e transazione');
    await main.getByPlaceholder('250.00').fill('100');

    await main.getByText('Seleziona tipo').click();
    await page.getByRole('button', { name: 'Entrata' }).click();

    await main.getByPlaceholder('Es. pulizie, idraulica').fill('test');

    await main.getByText('Seleziona origine').click();
    await page.getByRole('button', { name: 'Condominio', exact: true }).click();

    await main.getByRole('button', { name: 'Crea Transazione' }).click();

    await expect(page).toHaveURL(/\/studio\/finanze$/, { timeout: 15000 });
  });
});
