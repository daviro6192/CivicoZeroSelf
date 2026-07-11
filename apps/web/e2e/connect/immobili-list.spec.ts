import { test, expect } from '@playwright/test';

test.describe('connect immobili list', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/connect/immobili');
  });

  test('page loads with heading visible', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'I Miei Immobili' })).toBeVisible();
  });

  test('page shows property count', async ({ page }) => {
    await expect(page.getByText(/proprieta associate al tuo account/)).toBeVisible();
  });

  test('property card shows building name', async ({ page }) => {
    await expect(page.getByText('Condominio Roma 1')).toBeVisible();
  });

  test('property card shows building address', async ({ page }) => {
    await expect(page.getByText('Via Roma 1')).toBeVisible();
  });

  test('property card shows unit number', async ({ page }) => {
    const interno = page.getByText('Interno').locator('..');

    await expect(interno.getByText('1A')).toBeVisible();
  });

  test('property card shows floor', async ({ page }) => {
    const piano = page.getByText('Piano').first().locator('..');

    await expect(piano.getByText(/1/)).toBeVisible();
  });

  test('property card shows millesimi', async ({ page }) => {
    const millesimi = page.getByText('Millesimi').locator('..');

    await expect(millesimi.getByText('250/1000')).toBeVisible();
  });

  test('property card shows detail link', async ({ page }) => {
    await expect(page.getByText('Vedi dettagli')).toBeVisible();
  });

  test('clicking property card navigates to detail', async ({ page }) => {
    await page.getByText('Condominio Roma 1').click();

    await expect(page).toHaveURL(/\/connect\/immobili\/00000000-0000-0000-0000-000000000101/);
  });
});
