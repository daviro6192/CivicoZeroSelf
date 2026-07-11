import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('verifica-2fa page rendering', () => {
  test.skip('page without token shows error toast on submit attempt', async ({ page }) => {
    await page.goto('/verifica-2fa');

    const inputs = page.locator('input[inputmode="numeric"]');
    for (let i = 0; i < 6; i++) {
      await inputs.nth(i).fill(String(i + 1));
    }

    await page.getByRole('button', { name: /verifica$/i }).click();

    await expect(page.locator('[data-sonner-toast][data-type="error"]')).toBeVisible({
      timeout: 10_000,
    });
  });

  test('page with token renders OTP form', async ({ page }) => {
    await page.goto('/verifica-2fa?token=test-token');

    await expect(page.getByText('Verifica in due passaggi')).toBeVisible();
    await expect(page.getByText('Inserisci il codice a 6 cifre inviato al tuo dispositivo')).toBeVisible();
  });

  test('6 OTP inputs are visible', async ({ page }) => {
    await page.goto('/verifica-2fa?token=test-token');

    const inputs = page.locator('input[inputmode="numeric"]');
    await expect(inputs).toHaveCount(6);

    for (let i = 0; i < 6; i++) {
      await expect(inputs.nth(i)).toBeVisible();
      await expect(inputs.nth(i)).toHaveAttribute('maxlength', '1');
    }
  });

  test('countdown timer is visible', async ({ page }) => {
    await page.goto('/verifica-2fa?token=test-token');

    await expect(page.getByText(/Codice valido per \d{2}:\d{2}/)).toBeVisible();
  });

  test('resend button is visible', async ({ page }) => {
    await page.goto('/verifica-2fa?token=test-token');

    await expect(page.getByRole('button', { name: /invia nuovo codice/i })).toBeVisible();
  });

  test('submit button is visible and disabled when inputs are empty', async ({ page }) => {
    await page.goto('/verifica-2fa?token=test-token');

    const submitButton = page.getByRole('button', { name: /verifica$/i });
    await expect(submitButton).toBeVisible();
    await expect(submitButton).toBeDisabled();
  });
});
