import { test, expect } from '@playwright/test';

test.describe('empty states', () => {
  test.describe('protected pages redirect to login', () => {
    test('accessing /studio without session redirects to login', async ({ page }) => {
      await page.goto('/studio/dashboard');

      await expect(page).toHaveURL(/\/login\?redirect=/);
    });

    test('accessing /connect without session redirects to login', async ({ page }) => {
      await page.goto('/connect/home');

      await expect(page).toHaveURL(/\/login\?redirect=/);
    });

    test('redirect param preserves original destination', async ({ page }) => {
      await page.goto('/studio/immobili');

      await expect(page).toHaveURL(/\/login\?redirect=%2Fstudio%2Fimmobili/);
    });
  });

  test.describe('public pages load without data gracefully', () => {
    test('FAQ page renders default questions when CMS is unavailable', async ({ page }) => {
      await page.goto('/faq');

      await expect(page.getByRole('heading', { name: /domande frequenti/i })).toBeVisible();
      await expect(page.getByText(/come funziona la migrazione/i)).toBeVisible();
    });

    test('homepage renders default content when CMS is unavailable', async ({ page }) => {
      await page.goto('/');

      await expect(page.getByRole('heading', { level: 1, name: /gestione condominiale/i })).toBeVisible();
      await expect(page.getByText(/dashboard intelligente/i)).toBeVisible();
    });

    test('FAQ page shows contact fallback section', async ({ page }) => {
      await page.goto('/faq');

      await expect(page.getByText(/non hai trovato la risposta/i)).toBeVisible();
      const main = page.getByRole('main');
      await expect(main.getByRole('link', { name: /contattaci/i })).toBeVisible();
    });
  });
});
