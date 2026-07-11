import { test, expect } from '@playwright/test';

test.describe('finanze remaining tabs', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/finanze');
  });

  test('estratti conto tab renders without errors', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('tab', { name: 'Estratti Conto' }).click();
    await expect(main.getByRole('tab', { name: 'Estratti Conto' })).toHaveAttribute('data-state', 'active');
    await expect(main.getByText('Importa Estratto Conto')).toBeVisible();
  });

  test('estratti conto tab shows file upload area', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('tab', { name: 'Estratti Conto' }).click();
    await expect(main.getByText('Carica estratto conto (PDF o CSV)')).toBeVisible();
  });

  test('ripartizione tab renders without errors', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('tab', { name: 'Ripartizione' }).click();
    await expect(main.getByRole('tab', { name: 'Ripartizione' })).toHaveAttribute('data-state', 'active');
    await expect(main.getByText('Nessun consuntivo')).toBeVisible();
  });

  test('ripartizione tab shows empty state message', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('tab', { name: 'Ripartizione' }).click();
    await expect(main.getByText('Crea un bilancio consuntivo per visualizzare la ripartizione spese.')).toBeVisible();
  });

  test('preventivi tab renders without errors', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('tab', { name: 'Preventivi' }).click();
    await expect(main.getByRole('tab', { name: 'Preventivi' })).toHaveAttribute('data-state', 'active');
    await expect(main.getByText('Nessun bilancio')).toBeVisible();
  });

  test('preventivi tab shows empty state message', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('tab', { name: 'Preventivi' }).click();
    await expect(main.getByText('Crea un preventivo o consuntivo per visualizzare il confronto.')).toBeVisible();
  });

  test('clicking tabs preserves building selection', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Condominio Roma 1')).toBeVisible();
    await main.getByRole('tab', { name: 'Rate' }).click();
    await main.getByRole('tab', { name: 'Movimenti' }).click();
    await expect(main.getByText('Condominio Roma 1')).toBeVisible();
  });
});
