import { test, expect } from '@playwright/test';

const BUILDING_1_ID = '00000000-0000-0000-0000-000000000101';

test.describe('immobili detail finanze tab', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`/studio/immobili/${BUILDING_1_ID}?tab=finanze`);
  });

  test('finanze tab shows stat cards', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Saldo Cassa')).toBeVisible();
    await expect(main.getByText('Morosita Totale')).toBeVisible();
    await expect(main.getByText('Rate da Incassare')).toBeVisible();
    await expect(main.getByText('Fondo Riserva')).toBeVisible();
  });

  test('balance chart section is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Andamento Saldo')).toBeVisible();
  });

  test('sub-tabs are visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('tab', { name: 'Movimenti' })).toBeVisible();
    await expect(main.getByRole('tab', { name: 'Estratti Conto' })).toBeVisible();
    await expect(main.getByRole('tab', { name: 'Rate' })).toBeVisible();
    await expect(main.getByRole('tab', { name: 'Ripartizione' })).toBeVisible();
    await expect(main.getByRole('tab', { name: 'Preventivi' })).toBeVisible();
    await expect(main.getByRole('tab', { name: 'Rendiconto' })).toBeVisible();
    await expect(main.getByRole('tab', { name: 'Note Credito' })).toBeVisible();
  });

  test('default sub-tab is movimenti', async ({ page }) => {
    const main = page.getByRole('main');
    const movimentiTab = main.getByRole('tab', { name: 'Movimenti' });
    await expect(movimentiTab).toHaveAttribute('data-state', 'active');
  });
});
