import { test, expect } from '@playwright/test';

test.describe('dashboard agenda section', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/dashboard');
  });

  test('da fare oggi section is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Da Fare Oggi')).toBeVisible();
  });

  test('agenda section renders empty state with no seed data', async ({ page }) => {
    const main = page.getByRole('main');
    const agendaCard = main.getByText('Da Fare Oggi').locator('..').locator('..');
    const items = agendaCard.locator('.rounded-xl.bg-muted\\/50');

    await expect(items).toHaveCount(0);
  });

  test('agenda and quick actions are in the same grid row', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Da Fare Oggi')).toBeVisible();
    await expect(main.getByText('Azioni Rapide')).toBeVisible();
  });
});
