import { test, expect } from '@playwright/test';

test.describe('connect manutenzioni list page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/connect/manutenzioni');
  });

  test('page loads with status 200', async ({ page }) => {
    const response = await page.goto('/connect/manutenzioni');

    expect(response?.status()).toBe(200);
  });

  test('page title is visible', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Manutenzioni' })).toBeVisible();
  });

  test('page description is visible', async ({ page }) => {
    await expect(page.getByText('Interventi di manutenzione del tuo condominio')).toBeVisible();
  });

  test('empty state is shown when condomino has no maintenances', async ({ page }) => {
    await expect(page.getByText('Nessuna manutenzione')).toBeVisible();
  });

  test('empty state shows helper text', async ({ page }) => {
    await expect(page.getByText('Non ci sono manutenzioni in programma.')).toBeVisible();
  });
});
