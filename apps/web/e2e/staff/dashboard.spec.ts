import { test, expect } from '@playwright/test';

test.describe('staff dashboard page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/staff/dashboard');
  });

  test('page loads with status 200', async ({ page }) => {
    const response = await page.goto('/staff/dashboard');

    expect(response?.status()).toBe(200);
  });

  test('page header shows title and description', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    await expect(main.getByText('Panoramica operativa dello staff')).toBeVisible();
  });

  test('all four stat cards are visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Ticket Aperti')).toBeVisible();
    await expect(main.getByText('Ticket Risolti')).toBeVisible();
    await expect(main.getByText('Manutenzioni Attive')).toBeVisible();
    await expect(main.getByText('Manutenzioni Completate')).toBeVisible();
  });

  test('ticket aperti card shows count from seed', async ({ page }) => {
    const main = page.getByRole('main');
    const card = main.getByText('Ticket Aperti').locator('..');

    await expect(card.getByText('1')).toBeVisible();
  });

  test('ticket recenti section is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Ticket Recenti')).toBeVisible();
  });

  test('seed ticket appears in recent tickets', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Rumore molesto piano 3')).toBeVisible();
    await expect(main.getByText('Aperto')).toBeVisible();
  });

  test('manutenzioni recenti section is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Manutenzioni Recenti')).toBeVisible();
  });

  test('seed maintenance appears in recent maintenances', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Revisione ascensore')).toBeVisible();
  });

  test('vedi tutti link navigates to ticket list', async ({ page }) => {
    const main = page.getByRole('main');

    await main.getByRole('link', { name: 'Vedi tutti' }).click();

    await expect(page).toHaveURL(/\/staff\/ticket$/);
  });

  test('vedi tutte link navigates to manutenzioni list', async ({ page }) => {
    const main = page.getByRole('main');

    await main.getByRole('link', { name: 'Vedi tutte' }).click();

    await expect(page).toHaveURL(/\/staff\/manutenzioni$/);
  });

  test('gestisci ticket button is visible and links correctly', async ({ page }) => {
    const main = page.getByRole('main');
    const link = main.getByRole('link', { name: 'Gestisci Ticket' });

    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', '/staff/ticket');
  });

  test('gestisci manutenzioni button is visible and links correctly', async ({ page }) => {
    const main = page.getByRole('main');
    const link = main.getByRole('link', { name: 'Gestisci Manutenzioni' });

    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', '/staff/manutenzioni');
  });

  test('loading state resolves to final values', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Ticket Aperti')).toBeVisible();

    await expect(main.getByText('...')).toHaveCount(0);
  });
});
