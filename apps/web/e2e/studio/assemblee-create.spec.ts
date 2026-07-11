import { test, expect } from '@playwright/test';

test.describe('assemblee create page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/assemblee/nuova');
  });

  test('page loads with heading', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Nuova Assemblea' })).toBeVisible();
  });

  test('breadcrumb shows assemblee link', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('link', { name: 'Assemblee' })).toBeVisible();
  });

  test('dettagli assemblea card is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Dettagli Assemblea')).toBeVisible();
  });

  test('immobile selector is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Immobile').first()).toBeVisible();
    await expect(main.getByText('Seleziona immobile')).toBeVisible();
  });

  test('tipo selector is present with ordinaria default', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Tipo').first()).toBeVisible();
    await expect(main.getByText('Ordinaria')).toBeVisible();
  });

  test('titolo field is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByPlaceholder('es. Assemblea ordinaria annuale 2026')).toBeVisible();
  });

  test('data field is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Data').first()).toBeVisible();
  });

  test('ora field is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Ora')).toBeVisible();
  });

  test('luogo field is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByPlaceholder('es. Sala condominiale, piano terra')).toBeVisible();
  });

  test('convocazione fields are present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('I convocazione (opzionale)').first()).toBeVisible();
    await expect(main.getByText('II convocazione (opzionale)').first()).toBeVisible();
  });

  test('submit and cancel buttons are visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Crea Assemblea' })).toBeVisible();
    await expect(main.getByRole('button', { name: 'Annulla' })).toBeVisible();
  });

  test('crea assemblea button is disabled when form is empty', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Crea Assemblea' })).toBeDisabled();
  });

  test('annulla button navigates back', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('button', { name: 'Annulla' }).click();
    await page.waitForTimeout(500);
    const url = page.url();
    expect(url).not.toContain('/studio/assemblee/nuova');
  });
});
