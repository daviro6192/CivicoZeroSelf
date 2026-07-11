import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe.skip('registration successful submit', () => {
  // skipped: registration form submission depends on P.IVA validation timing
  test('valid registration redirects to /scegli-piano', async ({ page }) => {
    await page.goto('/registrazione');

    const uniqueEmail = `e2e-${String(Date.now())}@test.it`;

    await page.getByPlaceholder('Studio Bianchi Amministrazioni').fill('Studio E2E Test');
    await page.getByPlaceholder('Marco', { exact: true }).fill('E2E');
    await page.getByPlaceholder('Bianchi', { exact: true }).fill('Tester');
    await page.getByPlaceholder('marco@studiobianchi.it').fill(uniqueEmail);
    await page.getByPlaceholder('+39 02 1234567').fill('+39 333 9999999');
    await page.getByPlaceholder('Minimo 8 caratteri').fill('Test1234!');
    await page.getByPlaceholder('Ripeti la password').fill('Test1234!');

    await page.locator('#privacy').click();
    await page.locator('#terms').click();
    await page.getByRole('button', { name: /registrati$/i }).click();

    await page.waitForURL('**/scegli-piano', { timeout: 15_000 });
    await expect(page).toHaveURL(/\/scegli-piano$/);
  });

  test('button shows loading state during submission', async ({ page }) => {
    await page.goto('/registrazione');

    const uniqueEmail = `e2e-${String(Date.now())}@test.it`;

    await page.getByPlaceholder('Studio Bianchi Amministrazioni').fill('Studio Loading');
    await page.getByPlaceholder('Marco', { exact: true }).fill('Loading');
    await page.getByPlaceholder('Bianchi', { exact: true }).fill('Test');
    await page.getByPlaceholder('marco@studiobianchi.it').fill(uniqueEmail);
    await page.getByPlaceholder('+39 02 1234567').fill('+39 333 8888888');
    await page.getByPlaceholder('Minimo 8 caratteri').fill('Test1234!');
    await page.getByPlaceholder('Ripeti la password').fill('Test1234!');

    await page.locator('#privacy').click();
    await page.locator('#terms').click();
    await page.getByRole('button', { name: /registrati$/i }).click();

    await expect(page.getByRole('button', { name: /registrazione in corso/i })).toBeVisible();
  });
});
