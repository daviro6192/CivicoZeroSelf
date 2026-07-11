import { test, expect } from '@playwright/test';

test.use({ storageState: 'e2e/.auth/msw-super-admin.json' });

test.describe('admin dashboard (msw)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/admin/dashboard');
  });

  test('page loads without errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    const response = await page.goto('/admin/dashboard');

    expect(response?.status()).toBeLessThan(400);
    expect(errors).toHaveLength(0);
  });

  test('stat cards are visible', async ({ page }) => {
    await expect(page.getByText('Studi Totali')).toBeVisible();
    await expect(page.getByText('Utenti Totali')).toBeVisible();
    await expect(page.getByText('Ricavi Mensili')).toBeVisible();
    await expect(page.getByText('Abbonamenti Attivi')).toBeVisible();
  });

  test('activity log table is visible', async ({ page }) => {
    await expect(page.getByText('Log Attivita')).toBeVisible();

    const table = page.locator('table');
    await expect(table).toBeVisible();

    await expect(table.locator('thead th')).toHaveText(['Data', 'Azione', 'Attore', 'Destinazione', 'Tipo']);
  });

  test('activity log shows entries', async ({ page }) => {
    const rows = page.locator('table tbody tr');
    await expect(rows).toHaveCount(6);
  });

  test('activity log shows known entries', async ({ page }) => {
    await expect(page.getByText('Marco Bianchi')).toBeVisible();
    await expect(page.getByText('Pagamento fallito')).toBeVisible();
    await expect(page.getByText('Nuovo studio registrato')).toBeVisible();
  });

  test('activity log type badges render', async ({ page }) => {
    const infoBadge = page.locator('table tbody tr').first().getByText('info');
    await expect(infoBadge).toBeVisible();

    const errorBadge = page.locator('table tbody tr').nth(2).getByText('error');
    await expect(errorBadge).toBeVisible();
  });

  test('quick links card is visible', async ({ page }) => {
    await expect(page.getByText('Link Rapidi')).toBeVisible();
  });

  test('quick links contain expected items', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'Amministratori' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Piani' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Sistema' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'AI Settings' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Code' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Abbonamenti' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Data Breach' })).toBeVisible();
  });

  test('quick links navigate correctly', async ({ page }) => {
    await page.getByRole('link', { name: 'Amministratori' }).click();
    await expect(page).toHaveURL(/\/admin\/amministratori/);
  });
});
