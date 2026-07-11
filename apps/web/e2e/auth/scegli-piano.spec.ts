import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('scegli piano page rendering', () => {
  test('page loads with status 200 and heading', async ({ page }) => {
    const response = await page.goto('/scegli-piano');

    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { name: /scegli il tuo piano/i })).toBeVisible();
  });

  test('subtitle is visible', async ({ page }) => {
    await page.goto('/scegli-piano');

    await expect(page.getByText('Inizia gratis e passa a Pro quando vuoi')).toBeVisible();
  });

  test('free plan card is visible with name and description', async ({ page }) => {
    await page.goto('/scegli-piano');

    await expect(page.getByText('Freemium')).toBeVisible();
    await expect(page.getByText('Fino a 3 immobili, funzionalita base')).toBeVisible();
  });

  test('pro plan card is visible with name and description', async ({ page }) => {
    await page.goto('/scegli-piano');

    await expect(page.getByText('Pro').first()).toBeVisible();
    await expect(page.getByText('Immobili illimitati, tutte le funzionalita')).toBeVisible();
  });

  test('free plan shows price EUR 0', async ({ page }) => {
    await page.goto('/scegli-piano');

    await expect(page.getByText('EUR 0')).toBeVisible();
  });

  test('pro plan shows price EUR 29', async ({ page }) => {
    await page.goto('/scegli-piano');

    await expect(page.getByText('EUR 29')).toBeVisible();
  });

  test('pro plan has consigliato badge', async ({ page }) => {
    await page.goto('/scegli-piano');

    await expect(page.getByText('Consigliato')).toBeVisible();
  });

  test('free plan features include shared items', async ({ page }) => {
    await page.goto('/scegli-piano');

    const freeCard = page.locator('div.grid > div').first();

    await expect(freeCard.getByText('Gestione condomini base')).toBeVisible();
    await expect(freeCard.getByText('Ticketing')).toBeVisible();
    await expect(freeCard.getByText('Dashboard base')).toBeVisible();
  });

  test.skip('pro plan features include pro-only items', async ({ page }) => {
    // skipped: pro card feature text depends on plan config from API/mock
    await page.goto('/scegli-piano');

    const proCard = page.locator('div.grid > div').nth(1);

    await expect(proCard.getByText('Immobili illimitati')).toBeVisible();
    await expect(proCard.getByText('Finanza completa')).toBeVisible();
    await expect(proCard.getByText('Gestione morosita')).toBeVisible();
    await expect(proCard.getByText('AI - Analisi documenti')).toBeVisible();
  });

  test('inizia gratis button is visible', async ({ page }) => {
    await page.goto('/scegli-piano');

    await expect(page.getByRole('button', { name: /inizia gratis/i })).toBeVisible();
  });

  test('prova pro gratis button is visible', async ({ page }) => {
    await page.goto('/scegli-piano');

    await expect(page.getByRole('button', { name: /prova pro gratis/i })).toBeVisible();
  });

  test('clicking inizia gratis navigates away from scegli-piano', async ({ page }) => {
    await page.goto('/scegli-piano');

    await page.getByRole('button', { name: /inizia gratis/i }).click();

    await page.waitForURL((url) => !url.pathname.includes('/scegli-piano'));
    expect(page.url()).not.toContain('/scegli-piano');
  });

  test.skip('clicking prova pro gratis navigates away from scegli-piano', async ({ page }) => {
    await page.goto('/scegli-piano');

    await page.getByRole('button', { name: /prova pro gratis/i }).click();

    await page.waitForURL((url) => !url.pathname.includes('/scegli-piano'));
    expect(page.url()).not.toContain('/scegli-piano');
  });
});
