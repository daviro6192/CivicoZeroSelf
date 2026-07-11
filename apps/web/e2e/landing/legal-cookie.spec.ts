import { test, expect } from '@playwright/test';

test.describe('cookie policy page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/cookie-policy');
  });

  test('page loads with status 200', async ({ page }) => {
    const response = await page.goto('/cookie-policy');

    expect(response?.status()).toBe(200);
  });

  test('displays page heading', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1, name: /cookie policy/i })).toBeVisible();
  });

  test('displays subtitle about cookie usage', async ({ page }) => {
    await expect(page.getByText(/utilizzo dei cookie/i)).toBeVisible();
  });

  test('explains what cookies are', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /cosa sono i cookie/i })).toBeVisible();
    await expect(page.getByText(/piccoli file di testo/i)).toBeVisible();
  });

  test('displays technical cookies section', async ({ page }) => {
    await expect(page.getByText(/cookie tecnici/i)).toBeVisible();
    await expect(page.getByText(/sempre attivi/i)).toBeVisible();
  });

  test('displays analytics cookies section', async ({ page }) => {
    await expect(page.getByText(/cookie analitici/i)).toBeVisible();
    await expect(page.getByText('Opzionali')).toBeVisible();
  });

  test('displays profiling cookies section', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /cookie di profilazione/i })).toBeVisible();
    await expect(page.getByText('Non utilizzati')).toBeVisible();
  });

  test('displays cookie management section', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /gestione dei cookie/i })).toBeVisible();
  });

  test('displays last update date', async ({ page }) => {
    await expect(page.getByText(/ultimo aggiornamento/i)).toBeVisible();
  });
});
