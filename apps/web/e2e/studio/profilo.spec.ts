import { test, expect } from '@playwright/test';

test.describe('profile page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/profilo');
  });

  test('page loads with status 200', async ({ page }) => {
    const response = await page.goto('/studio/profilo');

    expect(response?.status()).toBe(200);
  });

  test('page heading is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Profilo' })).toBeVisible();
  });

  test('page description is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Gestisci il tuo account e le preferenze')).toBeVisible();
  });

  test('all three tabs are visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('tab', { name: 'Profilo' })).toBeVisible();
    await expect(main.getByRole('tab', { name: 'Sicurezza' })).toBeVisible();
    await expect(main.getByRole('tab', { name: 'Notifiche' })).toBeVisible();
  });

  test('profilo tab is active by default', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('tab', { name: 'Profilo' })).toHaveAttribute('data-state', 'active');
  });

  test('profilo tab shows personal data card', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Dati Personali')).toBeVisible();
  });

  test('profilo tab shows name field', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Nome completo')).toBeVisible();
  });

  test('profilo tab shows email field', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Email').first()).toBeVisible();
  });

  test('profilo tab shows phone field', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Telefono')).toBeVisible();
  });

  test('profilo tab shows save button', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Salva' })).toBeVisible();
  });

  test('name input is editable', async ({ page }) => {
    const main = page.getByRole('main');
    const input = main.locator('input').first();

    await input.fill('Test Utente');
    await expect(input).toHaveValue('Test Utente');
  });
});

test.describe('profile page - security tab', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/profilo');
    const main = page.getByRole('main');
    await main.getByRole('tab', { name: 'Sicurezza' }).click();
  });

  test('security tab is active after click', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('tab', { name: 'Sicurezza' })).toHaveAttribute('data-state', 'active');
  });

  test('change password card is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Cambia Password')).toBeVisible();
  });

  test('password fields are visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Password attuale')).toBeVisible();
    await expect(main.getByText('Nuova password')).toBeVisible();
    await expect(main.getByText('Conferma password')).toBeVisible();
  });

  test('update password button is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Aggiorna Password' })).toBeVisible();
  });

  test('update password button is disabled when fields empty', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Aggiorna Password' })).toBeDisabled();
  });

  test('2fa card is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Autenticazione a Due Fattori', { exact: true })).toBeVisible();
  });

  test('2fa setup button is visible when not configured', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Configura 2FA' })).toBeVisible();
  });

  test('passkey card is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Passkey').first()).toBeVisible();
  });

  test('passkey add button is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Aggiungi' })).toBeVisible();
  });

  test('sessions card is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Sessioni Attive')).toBeVisible();
  });

  test('current session badge is visible', () => {
    test.skip(true, 'requires real browser session, e2e uses token injection');
  });
});

test.describe('profile page - notifications tab', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/profilo');
    const main = page.getByRole('main');
    await main.getByRole('tab', { name: 'Notifiche' }).click();
  });

  test('notifications tab is active after click', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('tab', { name: 'Notifiche' })).toHaveAttribute('data-state', 'active');
  });

  test('notifications preferences heading is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Preferenze Notifiche')).toBeVisible();
  });

  test('all notification items are visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Email per nuovi ticket', { exact: true })).toBeVisible();
    await expect(main.getByText('Email pagamento rate', { exact: true })).toBeVisible();
    await expect(main.getByText('Email assemblee', { exact: true })).toBeVisible();
    await expect(main.getByText('Notifiche push', { exact: true })).toBeVisible();
    await expect(main.getByText('Report settimanale', { exact: true })).toBeVisible();
  });

  test('notification toggle switches are visible', async ({ page }) => {
    const main = page.getByRole('main');
    const switches = main.getByRole('switch');

    await expect(switches).toHaveCount(5);
  });

  test('save preferences button is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Salva Preferenze' })).toBeVisible();
  });
});
