import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('activation step 2 password setup', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/attivazione');
    await page.getByRole('button', { name: /simula scansione qr/i }).click();
    await expect(page.getByRole('heading', { name: /imposta la password/i })).toBeVisible();
  });

  test('heading "Imposta la password" is visible', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /imposta la password/i })).toBeVisible();
  });

  test('subtitle text is visible', async ({ page }) => {
    await expect(page.getByText('Scegli una password sicura per il tuo account')).toBeVisible();
  });

  test('welcome banner with placeholder name is visible', async ({ page }) => {
    await expect(page.getByText('Benvenuto,')).toBeVisible();
    await expect(page.getByText('Giuseppe Rossi')).toBeVisible();
  });

  test('password and confirm password fields are present', async ({ page }) => {
    await expect(page.getByPlaceholder('Minimo 8 caratteri')).toBeVisible();
    await expect(page.getByPlaceholder('Ripeti la password')).toBeVisible();
  });

  test('privacy and terms checkboxes are present and unchecked', async ({ page }) => {
    const privacyCheckbox = page.locator('#activate-privacy');
    const termsCheckbox = page.locator('#activate-terms');

    await expect(privacyCheckbox).toBeVisible();
    await expect(termsCheckbox).toBeVisible();
    await expect(privacyCheckbox).not.toBeChecked();
    await expect(termsCheckbox).not.toBeChecked();
  });

  test('privacy label text is visible', async ({ page }) => {
    await expect(page.getByText(/privacy policy/i)).toBeVisible();
  });

  test('terms label text is visible', async ({ page }) => {
    await expect(page.getByText(/termini di servizio/i)).toBeVisible();
  });

  test('submit button is disabled when fields are empty', async ({ page }) => {
    await expect(page.getByRole('button', { name: /continua/i })).toBeDisabled();
  });

  test('submit button stays disabled with short password', async ({ page }) => {
    await page.getByPlaceholder('Minimo 8 caratteri').fill('Short1');
    await page.getByPlaceholder('Ripeti la password').fill('Short1');
    await page.locator('#activate-privacy').click();
    await page.locator('#activate-terms').click();

    await expect(page.getByRole('button', { name: /continua/i })).toBeDisabled();
  });

  test('submit button stays disabled with mismatched passwords', async ({ page }) => {
    await page.getByPlaceholder('Minimo 8 caratteri').fill('ValidPass1!');
    await page.getByPlaceholder('Ripeti la password').fill('DifferentPass1!');
    await page.locator('#activate-privacy').click();
    await page.locator('#activate-terms').click();

    await expect(page.getByRole('button', { name: /continua/i })).toBeDisabled();
  });

  test('submit button stays disabled without privacy checkbox', async ({ page }) => {
    await page.getByPlaceholder('Minimo 8 caratteri').fill('ValidPass1!');
    await page.getByPlaceholder('Ripeti la password').fill('ValidPass1!');
    await page.locator('#activate-terms').click();

    await expect(page.getByRole('button', { name: /continua/i })).toBeDisabled();
  });

  test('submit button stays disabled without terms checkbox', async ({ page }) => {
    await page.getByPlaceholder('Minimo 8 caratteri').fill('ValidPass1!');
    await page.getByPlaceholder('Ripeti la password').fill('ValidPass1!');
    await page.locator('#activate-privacy').click();

    await expect(page.getByRole('button', { name: /continua/i })).toBeDisabled();
  });

  test('submit button enabled with valid matching passwords and both checkboxes', async ({ page }) => {
    await page.getByPlaceholder('Minimo 8 caratteri').fill('ValidPass1!');
    await page.getByPlaceholder('Ripeti la password').fill('ValidPass1!');
    await page.locator('#activate-privacy').click();
    await page.locator('#activate-terms').click();

    await expect(page.getByRole('button', { name: /continua/i })).toBeEnabled();
  });
});
