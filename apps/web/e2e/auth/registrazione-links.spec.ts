import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('registration page links', () => {
  test('"Accedi" link navigates to /login', async ({ page }) => {
    await page.goto('/registrazione');

    await page.getByRole('button', { name: /accedi/i }).click();

    await expect(page).toHaveURL(/\/login$/);
  });
});
