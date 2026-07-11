import { test, expect } from '@playwright/test';

test.describe('manutenzioni create page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/manutenzioni/nuova');
  });

  test('page loads with heading', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Nuova Manutenzione' })).toBeVisible();
  });

  test('breadcrumb shows Manutenzioni link', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('link', { name: 'Manutenzioni' })).toBeVisible();
  });

  test('title field is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByPlaceholder('Es. Riparazione perdita acqua piano 3')).toBeVisible();
  });

  test('building selector is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Immobile').first()).toBeVisible();
  });

  test('supplier selector is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Fornitore').first()).toBeVisible();
  });

  test('category selector is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Categoria').first()).toBeVisible();
  });

  test('priority selector is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Priorita').first()).toBeVisible();
  });

  test('cost field is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByPlaceholder('Es. 1500')).toBeVisible();
  });

  test('scheduled date field is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Data Programmata')).toBeVisible();
  });

  test('description textarea is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByPlaceholder("Descrivi l'intervento richiesto...")).toBeVisible();
  });

  test('submit button is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Crea Manutenzione' })).toBeVisible();
  });

  test('cancel button is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Annulla' })).toBeVisible();
  });

  test('cancel button navigates back to list', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('button', { name: 'Annulla' }).click();
    await expect(page).toHaveURL(/\/studio\/manutenzioni$/);
  });
});
