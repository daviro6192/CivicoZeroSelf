import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('verifica-2fa OTP input behavior', () => {
  test('typing a digit moves focus to next input', async ({ page }) => {
    await page.goto('/verifica-2fa?token=test-token');

    const inputs = page.locator('input[inputmode="numeric"]');
    await inputs.nth(0).focus();
    await page.keyboard.type('1');

    await expect(inputs.nth(0)).toHaveValue('1');
    await expect(inputs.nth(1)).toBeFocused();
  });

  test('typing all 6 digits enables submit button', async ({ page }) => {
    await page.goto('/verifica-2fa?token=test-token');

    const inputs = page.locator('input[inputmode="numeric"]');
    const submitButton = page.getByRole('button', { name: /verifica$/i });

    await expect(submitButton).toBeDisabled();

    for (let i = 0; i < 6; i++) {
      await inputs.nth(i).focus();
      await page.keyboard.type(String(i + 1));
    }

    await expect(submitButton).toBeEnabled();
  });

  test('backspace on empty input moves focus to previous input', async ({ page }) => {
    await page.goto('/verifica-2fa?token=test-token');

    const inputs = page.locator('input[inputmode="numeric"]');
    await inputs.nth(0).focus();
    await page.keyboard.type('1');
    await page.keyboard.type('2');

    await expect(inputs.nth(2)).toBeFocused();

    await inputs.nth(2).fill('');
    await page.keyboard.press('Backspace');

    await expect(inputs.nth(1)).toBeFocused();
  });

  test('non-numeric input is rejected', async ({ page }) => {
    await page.goto('/verifica-2fa?token=test-token');

    const inputs = page.locator('input[inputmode="numeric"]');
    await inputs.nth(0).focus();
    await page.keyboard.type('a');

    await expect(inputs.nth(0)).toHaveValue('');
  });
});
