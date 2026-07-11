import { test, expect } from '@playwright/test';

test.use({ storageState: 'e2e/.auth/msw-super-admin.json' });

test.describe('admin breach (msw)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/admin/breach');
  });

  test('page loads without errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    const response = await page.goto('/admin/breach');

    expect(response?.status()).toBeLessThan(400);
    expect(errors).toHaveLength(0);
  });

  test('page heading is visible', async ({ page }) => {
    await expect(page.getByText('Registro Data Breach')).toBeVisible();
  });

  test('nuovo report button is visible', async ({ page }) => {
    await expect(page.getByRole('button', { name: /Nuovo Report/ })).toBeVisible();
  });

  test('empty state is shown when no breaches exist', async ({ page }) => {
    await expect(page.getByText('Nessun breach registrato')).toBeVisible();
    await expect(page.getByText('Non sono stati registrati data breach')).toBeVisible();
  });

  test('nuovo report dialog opens', async ({ page }) => {
    await page.getByRole('button', { name: /Nuovo Report/ }).click();

    await expect(page.getByText('Nuovo Report Data Breach')).toBeVisible();
    await expect(page.getByLabel('Data Incidente')).toBeVisible();
    await expect(page.getByLabel('Descrizione')).toBeVisible();
    await expect(page.getByLabel('Gravita')).toBeVisible();
    await expect(page.getByLabel('Stato Notifiche')).toBeVisible();
    await expect(page.getByLabel('Dati Coinvolti')).toBeVisible();
  });

  test('nuovo report dialog has severity options', async ({ page }) => {
    await page.getByRole('button', { name: /Nuovo Report/ }).click();

    const severitySelect = page.getByLabel('Gravita');
    await expect(severitySelect.locator('option')).toHaveCount(4);
  });

  test('nuovo report dialog has notification status options', async ({ page }) => {
    await page.getByRole('button', { name: /Nuovo Report/ }).click();

    const notificationSelect = page.getByLabel('Stato Notifiche');
    await expect(notificationSelect.locator('option')).toHaveCount(3);
  });

  test('nuovo report dialog can be cancelled', async ({ page }) => {
    await page.getByRole('button', { name: /Nuovo Report/ }).click();
    await page.getByRole('button', { name: 'Annulla' }).click();

    await expect(page.getByText('Nuovo Report Data Breach')).not.toBeVisible();
  });

  test('nuovo report dialog has save button', async ({ page }) => {
    await page.getByRole('button', { name: /Nuovo Report/ }).click();

    await expect(page.getByRole('button', { name: 'Salva Report' })).toBeVisible();
  });
});
