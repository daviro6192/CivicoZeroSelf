import { test, expect } from '@playwright/test';

test.describe('connect profilo page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/connect/profilo');
  });

  test('page loads with status 200', async ({ page }) => {
    const response = await page.goto('/connect/profilo');

    expect(response?.status()).toBe(200);
  });

  test('page heading is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('heading', { name: 'Profilo' })).toBeVisible();
  });

  test('page description is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Gestisci il tuo account')).toBeVisible();
  });

  test('personal info card shows name field', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Nome completo')).toBeVisible();
  });

  test('personal info card shows email field', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Email').first()).toBeVisible();
  });

  test('personal info card shows phone field', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Telefono')).toBeVisible();
  });

  test('save button is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('button', { name: 'Salva' })).toBeVisible();
  });

  test('name input is editable', async ({ page }) => {
    const main = page.getByRole('main');
    const input = main.getByText('Nome completo').locator('..').locator('input');

    await input.fill('Test Nome');
    await expect(input).toHaveValue('Test Nome');
  });

  test('password card is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Cambia Password')).toBeVisible();
  });

  test('password card shows current password field', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Password attuale')).toBeVisible();
  });

  test('password card shows new password field', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Nuova password')).toBeVisible();
  });

  test('password card shows confirm password field', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Conferma password')).toBeVisible();
  });

  test('update password button is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('button', { name: 'Aggiorna' })).toBeVisible();
  });

  test('totp card is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('App Authenticator (TOTP)')).toBeVisible();
  });

  test('totp configure button is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('button', { name: 'Configura' })).toBeVisible();
  });

  test('passkey card is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Passkey').first()).toBeVisible();
  });

  test('passkey add button is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('button', { name: 'Aggiungi' })).toBeVisible();
  });

  test('passkey shows no passkey message', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Nessuna passkey registrata')).toBeVisible();
  });

  test('email verification card is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Verifica via Email')).toBeVisible();
  });

  test('privacy card is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Privacy e Dati Personali')).toBeVisible();
  });

  test('export data button is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('button', { name: 'Esporta' })).toBeVisible();
  });

  test('delete account button is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('button', { name: 'Elimina' })).toBeVisible();
  });
});
