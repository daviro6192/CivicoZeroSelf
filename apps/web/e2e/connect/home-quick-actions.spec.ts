import { test, expect } from '@playwright/test';

test.describe('connect home quick actions', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/connect/home');
  });

  test('paga rata action is visible', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'Paga Rata' })).toBeVisible();
  });

  test('segnalazione action is visible', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'Segnalazione' })).toBeVisible();
  });

  test('documenti action is visible', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'Documenti' })).toBeVisible();
  });

  test('assemblee action is visible', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'Assemblee' })).toBeVisible();
  });

  test('paga rata navigates to /connect/finanze/rate', async ({ page }) => {
    await page.getByRole('link', { name: 'Paga Rata' }).click();

    await expect(page).toHaveURL(/\/connect\/finanze\/rate/);
  });

  test('segnalazione navigates to /connect/segnalazioni/nuova', async ({ page }) => {
    await page.getByRole('link', { name: 'Segnalazione' }).click();

    await expect(page).toHaveURL(/\/connect\/segnalazioni\/nuova/);
  });

  test('documenti navigates to /connect/documenti', async ({ page }) => {
    await page.getByRole('link', { name: 'Documenti' }).click();

    await expect(page).toHaveURL(/\/connect\/documenti/);
  });

  test('assemblee navigates to /connect/assemblee', async ({ page }) => {
    await page.getByRole('link', { name: 'Assemblee' }).click();

    await expect(page).toHaveURL(/\/connect\/assemblee/);
  });

  test('extra navigation section is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Altro')).toBeVisible();
  });

  test('segnalazioni extra nav is visible', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'Segnalazioni' })).toBeVisible();
  });

  test('comunicazioni extra nav is visible', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'Comunicazioni' })).toBeVisible();
  });

  test('fornitori extra nav is visible', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'Fornitori' })).toBeVisible();
  });

  test('manutenzioni extra nav is visible', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'Manutenzioni' })).toBeVisible();
  });

  test('profilo extra nav is visible', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'Profilo' })).toBeVisible();
  });

  test('recent activity section is visible', async ({ page }) => {
    await expect(page.getByText('Attivita recente')).toBeVisible();
  });
});
