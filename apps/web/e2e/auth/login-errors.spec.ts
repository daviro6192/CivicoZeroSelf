import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('login error scenarios', () => {
  test.skip('wrong credentials show toast error', async ({ page }) => {
    await page.goto('/login');

    await page.locator('#email').fill('nonexistent@e2e.test');
    await page.locator('#password').fill('WrongPassword1!');
    await page.getByRole('button', { name: /accedi$/i }).click();

    await expect(page.locator('[data-sonner-toast][data-type="error"]')).toBeVisible({
      timeout: 10_000,
    });
  });

  test.skip('correct email with wrong password shows toast error', async ({ page }) => {
    await page.goto('/login');

    await page.locator('#email').fill('studio-admin@e2e.test');
    await page.locator('#password').fill('WrongPassword1!');
    await page.getByRole('button', { name: /accedi$/i }).click();

    await expect(page.locator('[data-sonner-toast][data-type="error"]')).toBeVisible({
      timeout: 10_000,
    });
  });

  test.skip('button shows loading state during submission', async ({ page }) => {
    await page.goto('/login');

    await page.locator('#email').fill('studio-admin@e2e.test');
    await page.locator('#password').fill('Test1234!');

    const submitButton = page.getByRole('button', { name: /accedi$/i });
    await submitButton.click();

    // Button text changes to "Accesso in corso..." during API call
    await expect(
      page
        .getByRole('button', { name: /accesso in corso/i })
        .or(page.getByRole('button', { name: /disconnetti e accedi/i })),
    ).toBeVisible({ timeout: 10_000 });
  });
});
