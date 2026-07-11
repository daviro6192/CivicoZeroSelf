import { test, expect } from '@playwright/test';

test.describe('supplier pagamenti page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/fornitore/pagamenti');
  });

  test('page loads with status 200', async ({ page }) => {
    const response = await page.goto('/fornitore/pagamenti');

    expect(response?.status()).toBe(200);
  });

  test('page header shows title', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('heading', { name: 'Pagamenti' })).toBeVisible();
  });

  test('page header shows description', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Riepilogo delle fatture e dei pagamenti')).toBeVisible();
  });

  test('stat card totale ricevuto is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Totale Ricevuto')).toBeVisible();
  });

  test('stat card totale ricevuto shows currency value', async ({ page }) => {
    const main = page.getByRole('main');
    const card = main.getByText('Totale Ricevuto').locator('..');

    await expect(card.getByText(/€/)).toBeVisible();
  });

  test('stat card in attesa is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('In Attesa').first()).toBeVisible();
  });

  test('stat card in attesa shows currency value', async ({ page }) => {
    const main = page.getByRole('main');
    const card = main.getByText('In Attesa').first().locator('..');

    await expect(card.getByText(/€/)).toBeVisible();
  });

  test('fatture card is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Fatture').first()).toBeVisible();
  });

  test('fatture table has all expected column headers', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('columnheader', { name: 'Numero' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Descrizione' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Data' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Importo' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Stato' })).toBeVisible();
  });

  test('table shows invoice FT-2026-001', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('FT-2026-001')).toBeVisible();
  });

  test('table shows invoice description', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Riparazione impianto idraulico')).toBeVisible();
  });

  test('table shows paid status badge', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Pagato').first()).toBeVisible();
  });

  test('table shows unpaid status badge', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Non Pagato').first()).toBeVisible();
  });

  test('table shows all 6 invoices', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('FT-2026-001')).toBeVisible();
    await expect(main.getByText('FT-2026-002')).toBeVisible();
    await expect(main.getByText('FT-2026-003')).toBeVisible();
    await expect(main.getByText('FT-2026-004')).toBeVisible();
    await expect(main.getByText('FT-2026-005')).toBeVisible();
    await expect(main.getByText('FT-2026-006')).toBeVisible();
  });

  test('table shows invoice amounts', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText(/2[.]?400,00/).first()).toBeVisible();
    await expect(main.getByText(/1[.]?800,00/)).toBeVisible();
    await expect(main.getByText(/3[.]?200,00/)).toBeVisible();
  });
});
