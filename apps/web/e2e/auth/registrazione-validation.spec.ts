import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('registration form validation', () => {
  test('submit button stays disabled without GDPR checkboxes', async ({ page }) => {
    await page.goto('/registrazione');

    await page.getByPlaceholder('Studio Bianchi Amministrazioni').fill('Studio Test');
    await page.getByPlaceholder('Marco', { exact: true }).fill('Test');
    await page.getByPlaceholder('Bianchi', { exact: true }).fill('User');
    await page.getByPlaceholder('marco@studiobianchi.it').fill('test@example.it');
    await page.getByPlaceholder('+39 02 1234567').fill('+39 333 1234567');
    await page.getByPlaceholder('Minimo 8 caratteri').fill('Test1234!');
    await page.getByPlaceholder('Ripeti la password').fill('Test1234!');

    await expect(page.getByRole('button', { name: /registrati$/i })).toBeDisabled();
  });

  test('submit button enabled only when privacy and terms are checked', async ({ page }) => {
    await page.goto('/registrazione');

    const submitButton = page.getByRole('button', { name: /registrati$/i });

    await page.locator('#privacy').click();
    await expect(submitButton).toBeDisabled();

    await page.locator('#terms').click();
    await expect(submitButton).toBeEnabled();
  });

  test('marketing checkbox is not required for submit', async ({ page }) => {
    await page.goto('/registrazione');

    await page.locator('#privacy').click();
    await page.locator('#terms').click();

    await expect(page.getByRole('button', { name: /registrati$/i })).toBeEnabled();
  });

  test('empty form submit triggers native validation', async ({ page }) => {
    await page.goto('/registrazione');

    await page.locator('#privacy').click();
    await page.locator('#terms').click();
    await page.getByRole('button', { name: /registrati$/i }).click();

    await expect(page).toHaveURL(/\/registrazione$/);
  });

  test.skip('password mismatch shows toast error', async ({ page }) => {
    await page.goto('/registrazione');

    await page.getByPlaceholder('Studio Bianchi Amministrazioni').fill('Studio Test');
    await page.getByPlaceholder('Marco', { exact: true }).fill('Test');
    await page.getByPlaceholder('Bianchi', { exact: true }).fill('User');
    await page.getByPlaceholder('marco@studiobianchi.it').fill('test@example.it');
    await page.getByPlaceholder('+39 02 1234567').fill('+39 333 1234567');
    await page.getByPlaceholder('Minimo 8 caratteri').fill('Test1234!');
    await page.getByPlaceholder('Ripeti la password').fill('DifferentPass1!');

    await page.locator('#privacy').click();
    await page.locator('#terms').click();

    const submitButton = page.getByRole('button', { name: /registrati$/i });
    await expect(submitButton).toBeEnabled();
    await submitButton.click();

    await expect(page.getByText('Le password non coincidono')).toBeVisible({ timeout: 10_000 });
  });
});
