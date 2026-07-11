import { test, expect } from '@playwright/test';

test.describe('terms of service page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/termini');
  });

  test('page loads with status 200', async ({ page }) => {
    const response = await page.goto('/termini');

    expect(response?.status()).toBe(200);
  });

  test('displays page heading', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1, name: /termini di servizio/i })).toBeVisible();
  });

  test('displays subtitle', async ({ page }) => {
    await expect(page.getByText(/condizioni generali di utilizzo/i)).toBeVisible();
  });

  test('displays section 1 - Oggetto', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /1\. oggetto/i })).toBeVisible();
    await expect(page.getByText(/strumenti digitali per la gestione condominiale/i)).toBeVisible();
  });

  test('displays section 2 - Registrazione e Account', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /2\. registrazione e account/i })).toBeVisible();
    await expect(page.getByText(/informazioni veritiere/i)).toBeVisible();
  });

  test('displays section 3 - Obblighi utente', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /3\. obblighi/i })).toBeVisible();
  });

  test('displays section 4 - Piani e Pagamenti', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /4\. piani e pagamenti/i })).toBeVisible();
    await expect(page.getByText(/freemium/i)).toBeVisible();
  });

  test('displays section 5 - Proprieta intellettuale', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /5\. propriet/i })).toBeVisible();
  });

  test('displays section 6 - Limitazione di responsabilita', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /6\. limitazione/i })).toBeVisible();
  });

  test('displays section 7 - Recesso e Cancellazione', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /7\. recesso/i })).toBeVisible();
  });

  test('displays section 8 - Foro competente', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /8\. foro competente/i })).toBeVisible();
    await expect(page.getByText(/milano/i)).toBeVisible();
  });

  test('displays last update date', async ({ page }) => {
    await expect(page.getByText(/ultimo aggiornamento/i)).toBeVisible();
  });
});
