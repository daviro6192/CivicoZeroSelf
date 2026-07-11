import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('activation URL token scenarios', () => {
  test('token in URL skips to step 2 directly', async ({ page }) => {
    await page.goto('/attivazione?token=test-token-123');

    await expect(page.getByRole('heading', { name: /imposta la password/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: /attiva il tuo account/i })).not.toBeVisible();
  });

  test('token in URL shows password form ready to fill', async ({ page }) => {
    await page.goto('/attivazione?token=test-token-123');

    await expect(page.getByPlaceholder('Minimo 8 caratteri')).toBeVisible();
    await expect(page.getByPlaceholder('Ripeti la password')).toBeVisible();
    await expect(page.locator('#activate-privacy')).toBeVisible();
    await expect(page.locator('#activate-terms')).toBeVisible();
  });

  test.skip('valid token allows activation to complete', async ({ page }) => {
    // skipped: requires real backend token validation
    await page.goto('/attivazione?token=valid-activation-token');

    await page.getByPlaceholder('Minimo 8 caratteri').fill('ValidPass1!');
    await page.getByPlaceholder('Ripeti la password').fill('ValidPass1!');
    await page.locator('#activate-privacy').click();
    await page.locator('#activate-terms').click();
    await page.getByRole('button', { name: /continua/i }).click();

    await expect(page).not.toHaveURL(/\/attivazione/);
  });

  test.skip('invalid token shows error', async ({ page }) => {
    // skipped: error handling for invalid tokens not yet implemented in UI
    await page.goto('/attivazione?token=fake-invalid-token');

    await page.getByPlaceholder('Minimo 8 caratteri').fill('ValidPass1!');
    await page.getByPlaceholder('Ripeti la password').fill('ValidPass1!');
    await page.locator('#activate-privacy').click();
    await page.locator('#activate-terms').click();
    await page.getByRole('button', { name: /continua/i }).click();

    await expect(page.locator('[data-sonner-toast][data-type="error"]')).toBeVisible({
      timeout: 10_000,
    });
  });
});
