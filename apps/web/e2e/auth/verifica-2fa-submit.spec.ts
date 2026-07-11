import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('verifica-2fa submit flow', () => {
  // The e2e seed does not include a user with totpEnabled=true.
  // When a TOTP-enabled user is added to the seed:
  // 1. Log in with 2FA user credentials
  // 2. Get redirected to /verifica-2fa?token=<temp-token>
  // 3. Generate a valid TOTP code using otplib with the user's secret
  // 4. Fill the 6 inputs and submit
  // 5. Assert redirect to the dashboard
  test.skip('valid TOTP code redirects to dashboard (needs TOTP user in seed)', () => {});

  // When a TOTP-enabled user is available:
  // 1. Navigate to /verifica-2fa with a valid temp token
  // 2. Enter wrong code "000000"
  // 3. Assert error toast is shown
  // 4. Assert OTP inputs are cleared
  test.skip('wrong TOTP code shows error toast (needs TOTP user in seed)', () => {});

  test.skip('submit without token shows error toast', async ({ page }) => {
    await page.goto('/verifica-2fa');

    const inputs = page.locator('input[inputmode="numeric"]');
    for (let i = 0; i < 6; i++) {
      await inputs.nth(i).focus();
      await page.keyboard.type(String(i + 1));
    }

    await page.getByRole('button', { name: /verifica$/i }).click();

    await expect(page.locator('[data-sonner-toast][data-type="error"]')).toBeVisible({
      timeout: 10_000,
    });
  });

  test.skip('submit button shows loading state during submission', async ({ page }) => {
    await page.goto('/verifica-2fa?token=test-token');

    const inputs = page.locator('input[inputmode="numeric"]');
    for (let i = 0; i < 6; i++) {
      await inputs.nth(i).focus();
      await page.keyboard.type(String(i + 1));
    }

    await page.getByRole('button', { name: /verifica$/i }).click();

    await expect(page.getByRole('button', { name: /verifica in corso/i })).toBeVisible();
  });
});
