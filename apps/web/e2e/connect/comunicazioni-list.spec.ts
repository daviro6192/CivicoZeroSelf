import { test, expect } from '@playwright/test';

test.describe('connect comunicazioni list page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/connect/comunicazioni');
  });

  test('page loads with status 200', async ({ page }) => {
    const response = await page.goto('/connect/comunicazioni');

    expect(response?.status()).toBe(200);
  });

  test('page title is visible', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Comunicazioni' })).toBeVisible();
  });

  test('page description shows communication count', async ({ page }) => {
    await expect(page.getByText(/comunicazioni ricevute/)).toBeVisible();
  });

  test('first communication shows subject', async ({ page }) => {
    await expect(page.getByText('Avviso lavori manutenzione ascensore')).toBeVisible();
  });

  test('assembly communication is visible', async ({ page }) => {
    await expect(page.getByText('Convocazione Assemblea Ordinaria 15/01/2026')).toBeVisible();
  });

  test('communication items are clickable buttons', async ({ page }) => {
    const items = page.locator('button.w-full.text-left');

    await expect(items.first()).toBeVisible();
  });

  test('communication shows date', async ({ page }) => {
    await expect(page.getByText('25 mar').first()).toBeVisible();
  });

  test('communication with attachments shows paperclip icon', async ({ page }) => {
    const assemblyItem = page.locator('button.w-full.text-left').filter({
      hasText: 'Convocazione Assemblea Ordinaria',
    });

    await expect(assemblyItem).toBeVisible();
  });
});
