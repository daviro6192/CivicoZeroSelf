import { test, expect } from '@playwright/test';

test.describe('connect documenti list page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/connect/documenti');
  });

  test('page loads with status 200', async ({ page }) => {
    const response = await page.goto('/connect/documenti');

    expect(response?.status()).toBe(200);
  });

  test('page title is visible', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Documenti' })).toBeVisible();
  });

  test('page shows document count', async ({ page }) => {
    await expect(page.getByText(/document[oi]/)).toBeVisible();
  });

  test('search input is visible', async ({ page }) => {
    await expect(page.getByPlaceholder('Cerca per nome o descrizione')).toBeVisible();
  });

  test('category filter shows all categories option', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Tutte le categorie' })).toBeVisible();
  });

  test('category filter shows verbali option', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Verbali' })).toBeVisible();
  });

  test('category filter shows bilanci option', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Bilanci' })).toBeVisible();
  });

  test('seed document verbale is visible', async ({ page }) => {
    await expect(page.getByText('Verbale assemblea 2025')).toBeVisible();
  });

  test('seed document shows verbale category label', async ({ page }) => {
    await expect(page.getByText('Verbale', { exact: false }).first()).toBeVisible();
  });

  test('filtering by verbali category still shows the document', async ({ page }) => {
    await page.getByRole('button', { name: 'Verbali' }).click();

    await expect(page.getByText('Verbale assemblea 2025')).toBeVisible();
  });

  test('filtering by bilanci category shows empty state', async ({ page }) => {
    await page.getByRole('button', { name: 'Bilanci' }).click();

    await expect(page.getByText('Nessun documento')).toBeVisible();
  });
});
