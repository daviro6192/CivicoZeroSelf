import { test, expect } from '@playwright/test';

test.describe('loading states', () => {
  test.describe('public pages load successfully', () => {
    test('homepage responds with 200 and renders', async ({ page }) => {
      const response = await page.goto('/');

      expect(response?.status()).toBe(200);
      await expect(page.getByRole('heading', { level: 1, name: /gestione condominiale/i })).toBeVisible();
    });

    test('FAQ page responds with 200 and renders', async ({ page }) => {
      const response = await page.goto('/faq');

      expect(response?.status()).toBe(200);
      await expect(page.getByRole('heading', { name: /domande frequenti/i })).toBeVisible();
    });

    test('login page responds with 200 and renders', async ({ page }) => {
      const response = await page.goto('/login');

      expect(response?.status()).toBe(200);
      // login page has no heading element; CardTitle is a div, verify via button
      await expect(page.getByRole('button', { name: /accedi$/i })).toBeVisible();
    });

    test('registration page responds with 200 and renders', async ({ page }) => {
      const response = await page.goto('/registrazione');

      expect(response?.status()).toBe(200);
      await expect(page.getByRole('heading', { name: /crea il tuo account/i })).toBeVisible();
    });

    test('privacy page responds with 200 and renders', async ({ page }) => {
      const response = await page.goto('/privacy');

      expect(response?.status()).toBe(200);
      await expect(page.getByRole('heading', { name: /privacy/i })).toBeVisible();
    });

    test('contattaci page responds with 200 and renders', async ({ page }) => {
      const response = await page.goto('/contattaci');

      expect(response?.status()).toBe(200);
      await expect(page.getByRole('heading', { name: /contattaci/i })).toBeVisible();
    });
  });

  test.describe('pages load within acceptable time', () => {
    const publicPages = [
      { path: '/', name: 'homepage' },
      { path: '/faq', name: 'faq' },
      { path: '/login', name: 'login' },
      { path: '/registrazione', name: 'registrazione' },
    ];

    for (const { path, name } of publicPages) {
      test(`${name} page loads within 10 seconds`, async ({ page }) => {
        const start = Date.now();
        await page.goto(path, { waitUntil: 'domcontentloaded' });
        const elapsed = Date.now() - start;

        expect(elapsed).toBeLessThan(10_000);
      });
    }
  });
});
