import { test, expect } from '@playwright/test';

test.describe('comunicazioni detail page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/comunicazioni/com1');
  });

  test('page loads with heading visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Dettaglio Comunicazione' })).toBeVisible();
  });

  test('page shows under construction message', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Pagina in costruzione')).toBeVisible();
  });
});
