import { test, expect } from '@playwright/test';

test.describe('rendiconto annuale page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/finanze/rendiconto');
  });

  test('page loads with heading', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Rendiconto Annuale' })).toBeVisible();
  });

  test('page description is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Aggregazione transazioni e nota sintetica esplicativa')).toBeVisible();
  });

  test('building selector is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Condominio').first()).toBeVisible();
  });

  test('building selector is populated with first building', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Condominio Roma 1')).toBeVisible();
  });

  test('year selector is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Anno', { exact: true })).toBeVisible();
  });

  test('year selector shows previous year by default', async ({ page }) => {
    const main = page.getByRole('main');
    const lastYear = String(new Date().getFullYear() - 1);
    await expect(main.getByText(lastYear).first()).toBeVisible();
  });

  test('rendiconto data area is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await page.waitForTimeout(1000);
    const hasReport = await main
      .getByText('Entrate')
      .isVisible()
      .catch(() => false);
    const hasEmpty = await main
      .getByText('Nessun rendiconto per il')
      .isVisible()
      .catch(() => false);
    expect(hasReport || hasEmpty).toBeTruthy();
  });

  test('empty state shows generate button when no report exists', async ({ page }) => {
    const main = page.getByRole('main');
    const hasEmpty = await main
      .getByText('Nessun rendiconto per il')
      .isVisible()
      .catch(() => false);
    if (hasEmpty) {
      await expect(main.getByRole('button', { name: 'Genera rendiconto' })).toBeVisible();
    }
  });

  test('report tabs are visible when report exists', async ({ page }) => {
    const main = page.getByRole('main');
    const hasReport = await main
      .getByText('Entrate')
      .isVisible({ timeout: 3000 })
      .catch(() => false);
    if (hasReport) {
      await expect(main.getByRole('tab', { name: 'Riepilogo spese' })).toBeVisible();
      await expect(main.getByRole('tab', { name: 'Distribuzione millesimi' })).toBeVisible();
      await expect(main.getByRole('tab', { name: 'Confronto preventivo' })).toBeVisible();
      await expect(main.getByRole('tab', { name: 'Note esplicative' })).toBeVisible();
    }
  });

  test('summary stat cards are visible when report exists', async ({ page }) => {
    const main = page.getByRole('main');
    const hasReport = await main
      .getByText('Entrate')
      .isVisible({ timeout: 3000 })
      .catch(() => false);
    if (hasReport) {
      await expect(main.getByText('Uscite')).toBeVisible();
      await expect(main.getByText('Saldo')).toBeVisible();
      await expect(main.getByText('Stato')).toBeVisible();
    }
  });

  test('building selector can switch buildings', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByText('Condominio Roma 1').click();
    await expect(page.getByText('Condominio Verdi 5')).toBeVisible();
  });
});
