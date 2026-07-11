import { test, expect } from '@playwright/test';

test.describe('studio settings - agency data', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/impostazioni');
  });

  test('agency name input has default value', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.locator('input[value="Studio Bianchi Amministrazioni"]')).toBeVisible();
  });

  test('agency piva input has default value', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.locator('input[value="12345678901"]')).toBeVisible();
  });

  test('agency cf input has default value', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.locator('input[value="BNCMRC80A01H501Z"]')).toBeVisible();
  });

  test('agency address input has default value', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.locator('input[value="Via Torino 42, 20123 Milano"]')).toBeVisible();
  });

  test('agency phone input has default value', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.locator('input[value="+39 02 1234567"]')).toBeVisible();
  });

  test('agency email input has default value', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.locator('input[value="info@studiobianchi.it"]')).toBeVisible();
  });

  test('agency pec input has default value', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.locator('input[value="studiobianchi@pec.it"]')).toBeVisible();
  });

  test('agency website input has default value', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.locator('input[value="www.studiobianchi.it"]')).toBeVisible();
  });

  test('agency name input is editable', async ({ page }) => {
    const main = page.getByRole('main');
    const input = main.locator('input').first();

    await expect(input).toHaveValue('Studio Bianchi Amministrazioni');
    await input.fill('Nuovo Nome Studio');
    await expect(input).toHaveValue('Nuovo Nome Studio');
  });

  test('smtp fields appear when toggle is enabled', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('tab', { name: 'SMTP' }).click();
    await main.getByRole('switch').click();

    await expect(main.getByText('Host SMTP')).toBeVisible();
    await expect(main.getByText('Porta')).toBeVisible();
    await expect(main.getByText('Username')).toBeVisible();
    await expect(main.getByText('Password')).toBeVisible();
    await expect(main.getByText('Email Mittente')).toBeVisible();
    await expect(main.getByText('Nome Mittente')).toBeVisible();
  });

  test('smtp save button appears when toggle is enabled', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('tab', { name: 'SMTP' }).click();
    await main.getByRole('switch').click();

    await expect(main.getByRole('button', { name: 'Salva Configurazione' })).toBeVisible();
  });

  test('smtp fields hidden when toggle is off', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('tab', { name: 'SMTP' }).click();

    await expect(main.getByText('Host SMTP')).not.toBeVisible();
  });
});
