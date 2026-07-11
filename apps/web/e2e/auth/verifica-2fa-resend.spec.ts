import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('verifica-2fa resend code', () => {
  test.skip('clicking resend shows confirmation toast', async ({ page }) => {
    await page.goto('/verifica-2fa?token=test-token');

    await page.getByRole('button', { name: /invia nuovo codice/i }).click();

    await expect(page.locator('[data-sonner-toast][data-type="info"]')).toBeVisible({
      timeout: 10_000,
    });
  });

  test('clicking resend clears OTP inputs', async ({ page }) => {
    await page.goto('/verifica-2fa?token=test-token');

    const inputs = page.locator('input[inputmode="numeric"]');
    for (let i = 0; i < 6; i++) {
      await inputs.nth(i).focus();
      await page.keyboard.type(String(i + 1));
    }

    await page.getByRole('button', { name: /invia nuovo codice/i }).click();

    for (let i = 0; i < 6; i++) {
      await expect(inputs.nth(i)).toHaveValue('');
    }
  });

  test('clicking resend resets the timer', async ({ page }) => {
    await page.goto('/verifica-2fa?token=test-token');

    // Wait a few seconds for the timer to tick down
    await page.waitForTimeout(3000);
    const timerBefore = await page.getByText(/Codice valido per \d{2}:\d{2}/).textContent();

    await page.getByRole('button', { name: /invia nuovo codice/i }).click();

    const timerAfter = await page.getByText(/Codice valido per \d{2}:\d{2}/).textContent();

    // After resend, timer should reset to 04:59
    expect(timerAfter).toContain('04:59');
    expect(timerAfter).not.toBe(timerBefore);
  });

  // When a TOTP-enabled user is added to the seed:
  // 1. Click resend and verify the API call is made
  // 2. Verify a new code can be generated and submitted successfully
  test.skip('resend triggers API call (needs TOTP user in seed)', () => {});
});
