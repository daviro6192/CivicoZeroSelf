import { test, expect } from '@playwright/test';

test.describe('dashboard ticket widget', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/dashboard');
  });

  test('ticket recenti section is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Ticket Recenti')).toBeVisible();
  });

  test('seed ticket is displayed with title and status', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Rumore molesto piano 3').first()).toBeVisible();
    await expect(main.getByText('Aperto').first()).toBeVisible();
  });

  test('vedi tutti link navigates to ticket list', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('link', { name: 'Vedi tutti' }).click();

    await expect(page).toHaveURL(/\/studio\/ticket$/);
  });

  test('clicking a ticket navigates to its detail page', async ({ page }) => {
    const main = page.getByRole('main');
    const ticketSection = main
      .getByText('Ticket Recenti')
      .locator('xpath=ancestor::div[contains(@class,"rounded-xl")]')
      .first();
    await ticketSection.getByText('Rumore molesto piano 3').click();

    await expect(page).toHaveURL(/\/studio\/ticket\/[a-f0-9-]+/);
  });
});

test.describe('dashboard assembly widget', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/dashboard');
  });

  test('prossime assemblee section is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Prossime Assemblee')).toBeVisible();
  });

  test('seed assembly is displayed with title and badges', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Assemblea ordinaria 2026').first()).toBeVisible();
    await expect(main.getByText('Ordinaria').first()).toBeVisible();
    await expect(main.getByText('Bozza').first()).toBeVisible();
  });

  test('vedi tutte link navigates to assembly list', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('link', { name: 'Vedi tutte' }).click();

    await expect(page).toHaveURL(/\/studio\/assemblee$/);
  });

  test('clicking an assembly navigates to its detail page', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByText('Assemblea ordinaria 2026').click();

    await expect(page).toHaveURL(/\/studio\/assemblee\/[a-f0-9-]+/);
  });
});
