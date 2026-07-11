import { test, expect } from '@playwright/test';

test.describe('finanze panoramica page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/finanze');
  });

  test('page loads with heading visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Finanze' })).toBeVisible();
  });

  test('page description is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Panoramica finanziaria dei tuoi condomini')).toBeVisible();
  });

  test('building selector is present and populated', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Condominio').first()).toBeVisible();
    await expect(main.getByText('Condominio Roma 1')).toBeVisible();
  });

  test('stat card saldo cassa is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Saldo Cassa')).toBeVisible();
  });

  test('stat card morosita totale is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Morosita Totale')).toBeVisible();
  });

  test('stat card rate da incassare is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Rate da Incassare')).toBeVisible();
  });

  test('stat card fondo riserva is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Fondo Riserva')).toBeVisible();
  });

  test('tab bar with all tabs is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('tab', { name: 'Movimenti' })).toBeVisible();
    await expect(main.getByRole('tab', { name: 'Estratti Conto' })).toBeVisible();
    await expect(main.getByRole('tab', { name: 'Rate' })).toBeVisible();
    await expect(main.getByRole('tab', { name: 'Ripartizione' })).toBeVisible();
    await expect(main.getByRole('tab', { name: 'Preventivi' })).toBeVisible();
  });

  test('default active tab is movimenti', async ({ page }) => {
    const main = page.getByRole('main');
    const movimentiTab = main.getByRole('tab', { name: 'Movimenti' });
    await expect(movimentiTab).toHaveAttribute('data-state', 'active');
  });

  test('building selector can switch buildings', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByText('Condominio Roma 1').click();
    await expect(page.getByText('Condominio Verdi 5')).toBeVisible();
  });
});
