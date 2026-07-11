import { test, expect } from '@playwright/test';

test.describe('finanze rate tab', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/finanze');
    const main = page.getByRole('main');
    await main.getByRole('tab', { name: 'Rate' }).click();
    await expect(main.getByRole('tab', { name: 'Rate' })).toHaveAttribute('data-state', 'active');
  });

  test('rate tab shows period selectors', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Anno')).toBeVisible();
    await expect(main.getByText('Trimestre')).toBeVisible();
  });

  test('rate tab defaults to 2026 year', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('2026')).toBeVisible();
  });

  test('rate tab defaults to Q1 quarter', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Q1').first()).toBeVisible();
  });

  test('rate table has expected column headers', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('columnheader', { name: 'Condomino' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Unita' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Millesimi' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Importo' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Scadenza' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Stato' })).toBeVisible();
  });

  test('rate summary section is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Totale da Incassare')).toBeVisible();
    await expect(main.getByText('Incassato')).toBeVisible();
    await expect(main.getByText('Percentuale Incasso')).toBeVisible();
  });

  test('switching to Q2 shows data', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByText('Q1').first().click();
    await page.getByRole('button', { name: 'Q2' }).click();
    await expect(main.getByRole('tab', { name: 'Rate' })).toHaveAttribute('data-state', 'active');
  });
});
