import { test, expect } from '@playwright/test';

const TICKET_1_ID = '00000000-0000-0000-0000-000000000701';

test.describe('ticket status change flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`/studio/ticket/${TICKET_1_ID}`);
  });

  test('open ticket shows prendi in carico button', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Prendi in Carico' })).toBeVisible();
  });

  test('open ticket does not show risolvi button', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Risolvi' })).toBeHidden();
  });

  test('clicking prendi in carico changes status to in lavorazione', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('button', { name: 'Prendi in Carico' }).click();
    await expect(main.getByText('In Lavorazione')).toBeVisible();
  });

  test('in lavorazione status shows risolvi button', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('button', { name: 'Prendi in Carico' }).click();
    await expect(main.getByRole('button', { name: 'Risolvi' })).toBeVisible();
  });

  test('in lavorazione status hides prendi in carico button', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('button', { name: 'Prendi in Carico' }).click();
    await expect(main.getByRole('button', { name: 'Prendi in Carico' })).toBeHidden();
  });

  test('clicking risolvi changes status to risolto', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('button', { name: 'Prendi in Carico' }).click();
    await main.getByRole('button', { name: 'Risolvi' }).click();
    await expect(main.getByText('Risolto')).toBeVisible();
  });
});
