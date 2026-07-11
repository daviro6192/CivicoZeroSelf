import { test, expect } from '@playwright/test';

test.describe('connect notifiche list page (msw)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/connect/notifiche');
  });

  test('page loads without errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    const response = await page.goto('/connect/notifiche');

    expect(response?.status()).toBeLessThan(400);
    expect(errors).toHaveLength(0);
  });

  test('page title is visible', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Notifiche' })).toBeVisible();
  });

  test('page shows unread count', async ({ page }) => {
    await expect(page.getByText(/non lette/)).toBeVisible();
  });

  test('mark all read button is visible when there are unread notifications', async ({ page }) => {
    await expect(page.getByRole('button', { name: /Segna tutte/ })).toBeVisible();
  });

  test('notification list shows items', async ({ page }) => {
    const items = page.locator('a.block.rounded-2xl.border');

    await expect(items.first()).toBeVisible();
    expect(await items.count()).toBeGreaterThan(0);
  });

  test('communication notification is visible', async ({ page }) => {
    await expect(page.getByText('Nuova comunicazione').first()).toBeVisible();
  });

  test('rate notification is visible', async ({ page }) => {
    await expect(page.getByText('Rata in scadenza')).toBeVisible();
  });

  test('ticket notification is visible', async ({ page }) => {
    await expect(page.getByText('Ticket aggiornato')).toBeVisible();
  });

  test('assembly notification is visible', async ({ page }) => {
    await expect(page.getByText('Assemblea convocata')).toBeVisible();
  });

  test('document notification is visible', async ({ page }) => {
    await expect(page.getByText('Nuovo documento')).toBeVisible();
  });

  test('unread notifications have highlighted style', async ({ page }) => {
    const unreadItem = page.locator('a.block.rounded-2xl.border').filter({
      hasText: 'Rata in scadenza',
    });

    await expect(unreadItem).toHaveClass(/border-primary/);
  });

  test('read notifications have default style', async ({ page }) => {
    const readItem = page.locator('a.block.rounded-2xl.border').filter({
      hasText: 'Assemblea convocata',
    });

    await expect(readItem).toHaveClass(/border-border/);
  });

  test('unread notifications show blue dot indicator', async ({ page }) => {
    const unreadItem = page.locator('a.block.rounded-2xl.border').filter({
      hasText: 'Rata in scadenza',
    });

    await expect(unreadItem.locator('.rounded-full.bg-primary')).toBeVisible();
  });

  test('notification shows body text', async ({ page }) => {
    await expect(page.getByText('La rata Q1 2026 di EUR 850,00 scade il 31/03')).toBeVisible();
  });

  test('notification shows date', async ({ page }) => {
    await expect(page.getByText(/24 mar/).first()).toBeVisible();
  });

  test('clicking mark all read removes unread indicators', async ({ page }) => {
    await page.getByRole('button', { name: /Segna tutte/ }).click();

    await expect(page.getByText('Tutte lette')).toBeVisible();
  });

  test('clicking mark all read hides the button', async ({ page }) => {
    await page.getByRole('button', { name: /Segna tutte/ }).click();

    await expect(page.getByRole('button', { name: /Segna tutte/ })).not.toBeVisible();
  });

  test('clicking a notification marks it as read', async ({ page }) => {
    const unreadItem = page.locator('a.block.rounded-2xl.border').filter({
      hasText: 'Rata in scadenza',
    });

    await unreadItem.click();
    await page.goto('/connect/notifiche');

    const item = page.locator('a.block.rounded-2xl.border').filter({
      hasText: 'Rata in scadenza',
    });

    await expect(item).toHaveClass(/border-border/);
  });
});
