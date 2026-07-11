import { test, expect } from '@playwright/test';

test.describe('studio settings page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/impostazioni');
  });

  test('page loads with status 200', async ({ page }) => {
    const response = await page.goto('/studio/impostazioni');

    expect(response?.status()).toBe(200);
  });

  test('page heading is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Impostazioni Studio' })).toBeVisible();
  });

  test('page description is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Configura il tuo studio di amministrazione')).toBeVisible();
  });

  test('all four tabs are visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('tab', { name: 'Agenzia' })).toBeVisible();
    await expect(main.getByRole('tab', { name: 'Staff' })).toBeVisible();
    await expect(main.getByRole('tab', { name: 'SMTP' })).toBeVisible();
    await expect(main.getByRole('tab', { name: 'Branding' })).toBeVisible();
  });

  test('agenzia tab is active by default', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('tab', { name: 'Agenzia' })).toHaveAttribute('data-state', 'active');
  });

  test('agenzia tab shows agency card title', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Dati Agenzia')).toBeVisible();
  });

  test('agenzia tab shows form fields', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Ragione Sociale')).toBeVisible();
    await expect(main.getByText('P.IVA')).toBeVisible();
    await expect(main.getByText('Codice Fiscale')).toBeVisible();
    await expect(main.getByText('Indirizzo')).toBeVisible();
    await expect(main.getByText('Telefono')).toBeVisible();
    await expect(main.getByText('PEC')).toBeVisible();
    await expect(main.getByText('Sito Web')).toBeVisible();
  });

  test('agenzia tab shows save button', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Salva' })).toBeVisible();
  });

  test('staff tab is clickable and shows content', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('tab', { name: 'Staff' }).click();

    await expect(main.getByRole('tab', { name: 'Staff' })).toHaveAttribute('data-state', 'active');
    await expect(main.getByText('Membri dello Staff')).toBeVisible();
  });

  test('staff tab shows invite button', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('tab', { name: 'Staff' }).click();

    await expect(main.getByRole('button', { name: 'Invita' })).toBeVisible();
  });

  test('staff tab shows table headers', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('tab', { name: 'Staff' }).click();

    await expect(main.getByRole('columnheader', { name: 'Nome' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Email' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Ruolo' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Stato' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Azioni' })).toBeVisible();
  });

  test('smtp tab is clickable and shows content', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('tab', { name: 'SMTP' }).click();

    await expect(main.getByRole('tab', { name: 'SMTP' })).toHaveAttribute('data-state', 'active');
    await expect(main.getByText('Configurazione SMTP')).toBeVisible();
  });

  test('smtp tab shows toggle switch', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('tab', { name: 'SMTP' }).click();

    await expect(main.getByRole('switch')).toBeVisible();
  });

  test('branding tab is clickable and shows content', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('tab', { name: 'Branding' }).click();

    await expect(main.getByRole('tab', { name: 'Branding' })).toHaveAttribute('data-state', 'active');
    await expect(main.getByText('Branding').first()).toBeVisible();
  });

  test('branding tab shows color inputs', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('tab', { name: 'Branding' }).click();

    await expect(main.getByText('Colore Primario')).toBeVisible();
    await expect(main.getByText('Colore Secondario')).toBeVisible();
  });

  test('branding tab shows logo placeholder', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('tab', { name: 'Branding' }).click();

    await expect(main.getByText('Logo').first()).toBeVisible();
  });

  test('branding tab shows save button', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('tab', { name: 'Branding' }).click();

    await expect(main.getByRole('button', { name: 'Salva Branding' })).toBeVisible();
  });
});
