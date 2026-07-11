import { test, expect } from '@playwright/test';

test.describe('connect assemblee list page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/connect/assemblee');
  });

  test('page loads with status 200', async ({ page }) => {
    const response = await page.goto('/connect/assemblee');

    expect(response?.status()).toBe(200);
  });

  test('page title is visible', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Assemblee' })).toBeVisible();
  });

  test('page description is visible', async ({ page }) => {
    await expect(page.getByText('Assemblee del tuo condominio')).toBeVisible();
  });

  test('upcoming tab is visible', async ({ page }) => {
    await expect(page.getByRole('tab', { name: 'Prossime' })).toBeVisible();
  });

  test('past tab is visible', async ({ page }) => {
    await expect(page.getByRole('tab', { name: 'Passate' })).toBeVisible();
  });

  test('upcoming tab is active by default', async ({ page }) => {
    await expect(page.getByRole('tab', { name: 'Prossime' })).toHaveAttribute('data-state', 'active');
  });

  test('upcoming tab shows empty state when no upcoming assemblies', async ({ page }) => {
    await expect(page.getByText('Nessuna assemblea')).toBeVisible();
  });

  test('upcoming tab shows empty state description', async ({ page }) => {
    await expect(page.getByText('Non ci sono assemblee programmate.')).toBeVisible();
  });

  test('past tab shows empty state when no past assemblies', async ({ page }) => {
    await page.getByRole('tab', { name: 'Passate' }).click();

    await expect(page.getByText('Nessuna assemblea')).toBeVisible();
  });

  test('past tab shows empty state description', async ({ page }) => {
    await page.getByRole('tab', { name: 'Passate' }).click();

    await expect(page.getByText('Non ci sono assemblee passate.')).toBeVisible();
  });

  test('switching to past tab deactivates upcoming tab', async ({ page }) => {
    await page.getByRole('tab', { name: 'Passate' }).click();

    await expect(page.getByRole('tab', { name: 'Passate' })).toHaveAttribute('data-state', 'active');
    await expect(page.getByRole('tab', { name: 'Prossime' })).toHaveAttribute('data-state', 'inactive');
  });
});
