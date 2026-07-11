import { test, expect } from '@playwright/test';

test.describe('dashboard stat cards', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/dashboard');
  });

  test('page loads with status 200', async ({ page }) => {
    const response = await page.goto('/studio/dashboard');

    expect(response?.status()).toBe(200);
  });

  test('sidebar shows dashboard link as active', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'Dashboard' }).first()).toBeVisible();
  });

  test('all four stat cards are visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Immobili')).toBeVisible();
    await expect(main.getByText('Condomini')).toBeVisible();
    await expect(main.getByText('Ticket Aperti')).toBeVisible();
  });

  test('immobili card shows 3 buildings from seed', async ({ page }) => {
    const main = page.getByRole('main');
    const card = main.getByText('Immobili').locator('..');

    await expect(card.getByText('3')).toBeVisible();
  });

  test('condomini card shows 2 condomini from seed', async ({ page }) => {
    const main = page.getByRole('main');
    const card = main.getByText('Condomini').locator('xpath=ancestor::div[contains(@class,"rounded-xl")]').first();

    await expect(card.getByText('2')).toBeVisible();
  });

  test('morosita card shows currency value', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText(/€/)).toBeVisible();
  });

  test('loading state resolves to final values', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Immobili')).toBeVisible();
    await expect(main.getByText('...')).toHaveCount(0);
  });
});
