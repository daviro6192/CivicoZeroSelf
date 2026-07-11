import { test, expect } from '@playwright/test';

test.describe('finanze movimenti tab', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/finanze');
    const main = page.getByRole('main');
    await expect(main.getByRole('tab', { name: 'Movimenti' })).toHaveAttribute('data-state', 'active');
  });

  test('transactions table has expected column headers', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('columnheader', { name: 'Data' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Descrizione' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Categoria' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Origine' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Importo' })).toBeVisible();
  });

  test('seed transaction quota condominiale gennaio is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Quota condominiale gennaio')).toBeVisible();
  });

  test('seed transaction bolletta luce scale is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Bolletta luce scale')).toBeVisible();
  });

  test('seed transaction manutenzione ascensore is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Manutenzione ascensore')).toBeVisible();
  });

  test('category badges are visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('quote condominiali').first()).toBeVisible();
    await expect(main.getByText('utenze')).toBeVisible();
    await expect(main.getByText('manutenzione').first()).toBeVisible();
  });

  test('origin badges are visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Condominio').first()).toBeVisible();
    await expect(main.getByText('Fornitore').first()).toBeVisible();
  });

  test('search bar filters transactions', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByPlaceholder('Cerca movimento...').fill('ascensore');
    await expect(main.getByText('Manutenzione ascensore')).toBeVisible();
    await expect(main.getByText('Quota condominiale gennaio')).toBeHidden();
  });

  test('type filter combobox is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Tutti').first()).toBeVisible();
  });

  test('each transaction row has edit button', async ({ page }) => {
    const main = page.getByRole('main');
    const editLinks = main.locator('a[href*="/studio/finanze/"][href*="/modifica"]');
    await expect(editLinks.first()).toBeVisible();
  });
});
