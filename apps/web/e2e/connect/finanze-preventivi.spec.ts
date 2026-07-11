import { test, expect } from '@playwright/test';

test.describe('connect finanze preventivi page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/connect/finanze/preventivi');
  });

  test('page loads with status 200', async ({ page }) => {
    const response = await page.goto('/connect/finanze/preventivi');

    expect(response?.status()).toBe(200);
  });

  test('page header shows preventivi title', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('heading', { name: 'Preventivi' })).toBeVisible();
  });

  test('page header shows description', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Bilancio preventivo del tuo condominio')).toBeVisible();
  });

  test('year selector is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Preventivo 2026').first()).toBeVisible();
  });

  test('ai result card title is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Riepilogo Preventivo')).toBeVisible();
  });

  test('ai badge is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('AI').first()).toBeVisible();
  });

  test('expense detail heading is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Dettaglio Voci di Spesa')).toBeVisible();
  });

  test('table header shows categoria', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('columnheader', { name: 'Categoria' })).toBeVisible();
  });

  test('table header shows importo previsto', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('columnheader', { name: 'Importo Previsto' })).toBeVisible();
  });

  test('table header shows note', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('columnheader', { name: 'Note' })).toBeVisible();
  });

  test('table shows pulizie budget item', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('cell', { name: 'Pulizie' })).toBeVisible();
  });

  test('table shows manutenzione budget item', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('cell', { name: 'Manutenzione', exact: true })).toBeVisible();
  });

  test('table shows ascensore budget item', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('cell', { name: 'Ascensore' })).toBeVisible();
  });

  test('table shows totale row', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('cell', { name: 'Totale' })).toBeVisible();
  });

  test('table shows note for pulizie', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Contratto annuale rinnovato')).toBeVisible();
  });

  test('table shows note for manutenzione', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Incluso fondo imprevisti')).toBeVisible();
  });
});
