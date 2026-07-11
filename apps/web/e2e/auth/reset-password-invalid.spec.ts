import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('reset password invalid token scenarios', () => {
  test('no token shows invalid token view', async ({ page }) => {
    await page.goto('/reset-password');

    await expect(page.getByRole('heading', { name: /link non valido/i })).toBeVisible();
  });

  test.skip('fake token shows invalid token view', async ({ page }) => {
    await page.goto('/reset-password?token=fake-token');

    await expect(page.getByRole('heading', { name: /link non valido/i })).toBeVisible();
  });

  test('empty token shows invalid token view', async ({ page }) => {
    await page.goto('/reset-password?token=');

    await expect(page.getByRole('heading', { name: /link non valido/i })).toBeVisible();
  });

  test('invalid token view shows error description', async ({ page }) => {
    await page.goto('/reset-password');

    await expect(page.getByText(/il link di reset password non e valido o e scaduto/i)).toBeVisible();
  });

  test('"Richiedi nuovo link" navigates to /recupera-password', async ({ page }) => {
    await page.goto('/reset-password');

    await page.getByRole('button', { name: /richiedi nuovo link/i }).click();

    await expect(page).toHaveURL(/\/recupera-password$/);
  });
});
