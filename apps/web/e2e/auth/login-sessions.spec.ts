import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

async function loginWithSessionHandling(page: import('@playwright/test').Page): Promise<void> {
  await page.locator('#email').fill('studio-admin@e2e.test');
  await page.locator('#password').fill('Test1234!');
  await page.getByRole('button', { name: /accedi$/i }).click();

  const sessionBtn = page.getByRole('button', { name: /disconnetti e accedi/i });
  try {
    await sessionBtn.waitFor({ state: 'visible', timeout: 5_000 });
    await sessionBtn.click();
  } catch {
    // dialog did not appear, continue
  }
}

test.describe('login session persistence', () => {
  test.skip('login redirects to role dashboard', async ({ page }) => {
    await page.goto('/login');

    await loginWithSessionHandling(page);

    await page.waitForURL('**/studio/dashboard', { timeout: 15_000 });
    await expect(page).toHaveURL(/\/studio\/dashboard$/);
  });

  test.skip('authenticated user visiting /login is redirected away', async ({ page }) => {
    await page.goto('/login');
    await loginWithSessionHandling(page);
    await page.waitForURL('**/studio/dashboard', { timeout: 15_000 });

    await page.goto('/login');

    await expect(page).not.toHaveURL(/\/login$/, { timeout: 10_000 });
  });
});
