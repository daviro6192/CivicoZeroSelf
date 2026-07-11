import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('login 2FA redirect', () => {
  // The e2e seed does not include a user with totpEnabled=true.
  // When a 2FA-enabled user logs in, the app redirects to /verifica-2fa
  // with a temporary access token as query parameter.
  test.skip('user with totp enabled is redirected to /verifica-2fa', async ({ page }) => {
    await page.goto('/login');

    await page.locator('#email').fill('2fa-user@e2e.test');
    await page.locator('#password').fill('Test1234!');
    await page.getByRole('button', { name: /accedi$/i }).click();

    await page.waitForURL('**/verifica-2fa**', { timeout: 15_000 });
    await expect(page).toHaveURL(/\/verifica-2fa\?token=/);
  });
});
