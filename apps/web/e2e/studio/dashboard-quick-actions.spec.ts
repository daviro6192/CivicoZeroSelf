import { test, expect } from '@playwright/test';

test.describe('dashboard quick actions', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/dashboard');
  });

  test('azioni rapide section is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Azioni Rapide')).toBeVisible();
  });

  test('all six quick action buttons are present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('link', { name: 'Immobile' })).toBeVisible();
    await expect(main.getByRole('link', { name: 'Condomino' })).toBeVisible();
    await expect(main.getByRole('link', { name: 'Fornitore' })).toBeVisible();
    await expect(main.getByRole('link', { name: 'Manutenzione' })).toBeVisible();
    await expect(main.getByRole('link', { name: 'Assemblea' })).toBeVisible();
    await expect(main.getByRole('link', { name: 'Documento' })).toBeVisible();
  });

  test('immobile action navigates to /studio/immobili/nuovo', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('link', { name: 'Immobile' }).click();

    await expect(page).toHaveURL(/\/studio\/immobili\/nuovo/);
  });

  test('condomino action navigates to /studio/condomini/nuovo', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('link', { name: 'Condomino' }).click();

    await expect(page).toHaveURL(/\/studio\/condomini\/nuovo/);
  });

  test('fornitore action navigates to /studio/fornitori/nuovo', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('link', { name: 'Fornitore' }).click();

    await expect(page).toHaveURL(/\/studio\/fornitori\/nuovo/);
  });

  test('manutenzione action navigates to /studio/manutenzioni/nuova', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('link', { name: 'Manutenzione' }).click();

    await expect(page).toHaveURL(/\/studio\/manutenzioni\/nuova/);
  });

  test('assemblea action navigates to /studio/assemblee/nuova', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('link', { name: 'Assemblea' }).click();

    await expect(page).toHaveURL(/\/studio\/assemblee\/nuova/);
  });

  test('documento action navigates to /studio/documenti/upload', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('link', { name: 'Documento' }).click();

    await expect(page).toHaveURL(/\/studio\/documenti\/upload/);
  });
});
