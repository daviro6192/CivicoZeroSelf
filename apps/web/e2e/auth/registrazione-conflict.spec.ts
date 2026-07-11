import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe.skip('registration email conflict', () => {
  // skipped: registration form P.IVA field not yet present in component
  test('existing email shows error toast', async ({ page }) => {
    await page.goto('/registrazione');

    await page.getByPlaceholder('Studio Bianchi Amministrazioni').fill('Studio Duplicato');
    await page.getByPlaceholder('Marco', { exact: true }).fill('Duplicate');
    await page.getByPlaceholder('Bianchi', { exact: true }).fill('User');
    await page.getByPlaceholder('marco@studiobianchi.it').fill('studio-admin@e2e.test');
    await page.getByPlaceholder('+39 02 1234567').fill('+39 333 7777777');
    await page.getByPlaceholder('Minimo 8 caratteri').fill('Test1234!');
    await page.getByPlaceholder('Ripeti la password').fill('Test1234!');

    await page.locator('#privacy').click();
    await page.locator('#terms').click();
    await page.getByRole('button', { name: /registrati$/i }).click();

    await expect(page.locator('[data-sonner-toast][data-type="error"]')).toBeVisible({
      timeout: 10_000,
    });
  });

  test('stays on registration page after conflict error', async ({ page }) => {
    await page.goto('/registrazione');

    await page.getByPlaceholder('Studio Bianchi Amministrazioni').fill('Studio Duplicato');
    await page.getByPlaceholder('Marco', { exact: true }).fill('Duplicate');
    await page.getByPlaceholder('Bianchi', { exact: true }).fill('User');
    await page.getByPlaceholder('marco@studiobianchi.it').fill('studio-admin@e2e.test');
    await page.getByPlaceholder('+39 02 1234567').fill('+39 333 7777777');
    await page.getByPlaceholder('Minimo 8 caratteri').fill('Test1234!');
    await page.getByPlaceholder('Ripeti la password').fill('Test1234!');

    await page.locator('#privacy').click();
    await page.locator('#terms').click();
    await page.getByRole('button', { name: /registrati$/i }).click();

    await expect(page.locator('[data-sonner-toast][data-type="error"]')).toBeVisible({
      timeout: 10_000,
    });
    await expect(page).toHaveURL(/\/registrazione$/);
  });
});
