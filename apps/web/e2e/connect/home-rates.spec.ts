import { test, expect } from '@playwright/test';

test.describe('connect home rates info', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/connect/home');
  });

  test('unpaid alert is visible when unpaid rates exist', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Hai una rata da pagare')).toBeVisible();
  });

  test('unpaid alert shows total amount', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText(/750,00/).first()).toBeVisible();
  });

  test('unpaid alert links to rate page', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('link', { name: /rata da pagare/i })).toBeVisible();
  });

  test('next rate card is visible with amount', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Prossima rata')).toBeVisible();
    await expect(main.getByText(/750,00/).first()).toBeVisible();
  });

  test('next rate card shows due date', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText(/30 giugno 2026/)).toBeVisible();
  });

  test('next rate card has detail link', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('link', { name: 'Vedi Dettaglio' })).toBeVisible();
  });

  test('all paid banner is not shown when unpaid rates exist', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Tutto in regola!')).toBeHidden();
  });
});
