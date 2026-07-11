import { test, expect } from '@playwright/test';

test.use({ storageState: 'e2e/.auth/connect-user.json' });

test.describe('404 not found page', () => {
  test('navigating to unknown route shows 404 page', async ({ page }) => {
    await page.goto('/pagina-inesistente');

    await expect(page.getByText('404')).toBeVisible();
    await expect(page.getByRole('heading', { name: /pagina non trovata/i })).toBeVisible();
  });

  test('404 page shows descriptive message', async ({ page }) => {
    await page.goto('/pagina-inesistente');

    await expect(page.getByText(/la pagina che stai cercando non esiste o.*stata spostata/i)).toBeVisible();
  });

  test('404 page has "Torna alla home" link that navigates to /', async ({ page }) => {
    await page.goto('/pagina-inesistente');

    await page.getByRole('link', { name: /torna alla home/i }).click();

    await expect(page).toHaveURL('/');
  });

  test('404 page has "Torna indietro" button', async ({ page }) => {
    await page.goto('/pagina-inesistente');

    await expect(page.getByRole('button', { name: /torna indietro/i })).toBeVisible();
  });

  test('deeply nested unknown route shows 404 page', async ({ page }) => {
    await page.goto('/connect/non-esiste');

    await expect(page.getByText('404')).toBeVisible();
    await expect(page.getByRole('heading', { name: /pagina non trovata/i })).toBeVisible();
  });
});
