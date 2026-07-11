import { test, expect } from '@playwright/test';

test.describe('connect home property card', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/connect/home');
  });

  test('page loads with status 200', async ({ page }) => {
    const response = await page.goto('/connect/home');

    expect(response?.status()).toBe(200);
  });

  test('hero card shows building name', async ({ page }) => {
    await expect(page.getByText('Condominio Roma 1')).toBeVisible();
  });

  test('hero card shows unit number and floor', async ({ page }) => {
    await expect(page.getByText('1A, Piano 1')).toBeVisible();
  });

  test('hero card shows building address', async ({ page }) => {
    await expect(page.getByText('Via Roma 1')).toBeVisible();
  });
});
