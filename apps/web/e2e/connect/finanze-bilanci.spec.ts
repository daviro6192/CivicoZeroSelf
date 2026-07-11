import { test, expect } from '@playwright/test';

test.describe('connect finanze bilanci page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/connect/finanze/bilanci');
  });

  test('page loads with status 200', async ({ page }) => {
    const response = await page.goto('/connect/finanze/bilanci');

    expect(response?.status()).toBe(200);
  });

  test('page header shows bilanci title', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('heading', { name: 'Bilanci' })).toBeVisible();
  });

  test('page header shows description', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Bilancio consuntivo del tuo condominio')).toBeVisible();
  });

  test('year selector is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Consuntivo 2025').first()).toBeVisible();
  });

  test('ai result card title is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Riepilogo Bilancio')).toBeVisible();
  });

  test('ai badge is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('AI').first()).toBeVisible();
  });

  test('expense table header shows categoria', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('columnheader', { name: 'Categoria' })).toBeVisible();
  });

  test('expense table header shows importo', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('columnheader', { name: 'Importo' })).toBeVisible();
  });

  test('expense table header shows percentuale', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('columnheader', { name: 'Percentuale' })).toBeVisible();
  });

  test('expense table shows pulizie category', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('cell', { name: 'Pulizie' })).toBeVisible();
  });

  test('expense table shows manutenzione category', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('cell', { name: 'Manutenzione' })).toBeVisible();
  });

  test('expense table shows totale row', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('cell', { name: 'Totale' })).toBeVisible();
  });

  test('riepilogo spese heading is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Riepilogo Spese')).toBeVisible();
  });
});
