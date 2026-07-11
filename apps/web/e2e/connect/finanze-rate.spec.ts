import { test, expect } from '@playwright/test';

test.describe('connect finanze rate page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/connect/finanze/rate');
  });

  test('page loads with status 200', async ({ page }) => {
    const response = await page.goto('/connect/finanze/rate');

    expect(response?.status()).toBe(200);
  });

  test('page title is visible', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Le Mie Rate' })).toBeVisible();
  });

  test('page description is visible', async ({ page }) => {
    await expect(page.getByText('Riepilogo dei pagamenti condominiali')).toBeVisible();
  });

  test('year selector shows 2026 button', async ({ page }) => {
    await expect(page.getByRole('button', { name: '2026' })).toBeVisible();
  });

  test('year selector shows 2025 button', async ({ page }) => {
    await expect(page.getByRole('button', { name: '2025' })).toBeVisible();
  });

  test('2026 is selected by default', async ({ page }) => {
    const btn2026 = page.getByRole('button', { name: '2026' });

    await expect(btn2026).toHaveClass(/bg-primary/);
  });

  test('summary ring shows percentage', async ({ page }) => {
    await expect(page.getByText('50%')).toBeVisible();
  });

  test('summary shows totale anno label', async ({ page }) => {
    await expect(page.getByText('Totale anno')).toBeVisible();
  });

  test('summary shows pagato label', async ({ page }) => {
    await expect(page.getByText('Pagato')).toBeVisible();
  });

  test('summary shows da pagare label', async ({ page }) => {
    await expect(page.getByText('Da pagare')).toBeVisible();
  });

  test('summary shows rate count', async ({ page }) => {
    await expect(page.getByText('1/2 rate pagate')).toBeVisible();
  });

  test('rate card Q1 is visible', async ({ page }) => {
    await expect(page.getByText('Q1').first()).toBeVisible();
  });

  test('rate card Q1 shows quarter label', async ({ page }) => {
    await expect(page.getByText('Gen - Mar')).toBeVisible();
  });

  test('rate card Q2 is visible', async ({ page }) => {
    await expect(page.getByText('Q2').first()).toBeVisible();
  });

  test('rate card Q2 shows quarter label', async ({ page }) => {
    await expect(page.getByText('Apr - Giu')).toBeVisible();
  });

  test('rate card shows amount 750', async ({ page }) => {
    await expect(page.getByText(/750,00/).first()).toBeVisible();
  });

  test('paid rate has ricevuta button', async ({ page }) => {
    await expect(page.getByText('Ricevuta')).toBeVisible();
  });

  test('switching to 2025 shows empty state', async ({ page }) => {
    await page.getByRole('button', { name: '2025' }).click();

    await expect(page.getByText('Nessuna rata per il 2025')).toBeVisible();
  });

  test('switching back to 2026 shows rates again', async ({ page }) => {
    await page.getByRole('button', { name: '2025' }).click();
    await page.getByRole('button', { name: '2026' }).click();

    await expect(page.getByText('Q1').first()).toBeVisible();
  });
});
