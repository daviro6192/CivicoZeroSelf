import { test, expect } from '@playwright/test';

test.describe('supplier profilo page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/fornitore/profilo');
  });

  test('page loads with status 200', async ({ page }) => {
    const response = await page.goto('/fornitore/profilo');

    expect(response?.status()).toBe(200);
  });

  test('page header shows title', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('heading', { name: 'Profilo Aziendale' })).toBeVisible();
  });

  test('page header shows description', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Gestisci le informazioni della tua azienda')).toBeVisible();
  });

  test('dati aziendali card is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Dati Aziendali')).toBeVisible();
  });

  test('dati aziendali shows ragione sociale label', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Ragione Sociale')).toBeVisible();
  });

  test('dati aziendali shows categoria label', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Categoria')).toBeVisible();
  });

  test('dati aziendali shows piva label', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('P.IVA')).toBeVisible();
  });

  test('dati aziendali shows iban label', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('IBAN')).toBeVisible();
  });

  test('informazioni di contatto card is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Informazioni di Contatto')).toBeVisible();
  });

  test('contact form shows referente label', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Referente')).toBeVisible();
  });

  test('contact form shows email label', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Email')).toBeVisible();
  });

  test('contact form shows telefono label', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Telefono')).toBeVisible();
  });

  test('contact form shows indirizzo label', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Indirizzo')).toBeVisible();
  });

  test('salva modifiche button is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('button', { name: 'Salva Modifiche' })).toBeVisible();
  });

  test('referente input is editable', async ({ page }) => {
    const main = page.getByRole('main');
    const input = main.getByText('Referente').locator('..').locator('input');

    await input.fill('Nuovo Referente');
    await expect(input).toHaveValue('Nuovo Referente');
  });

  test('email input is editable', async ({ page }) => {
    const main = page.getByRole('main');
    const input = main.getByText('Email', { exact: true }).locator('..').locator('input');

    await input.fill('nuovo@email.it');
    await expect(input).toHaveValue('nuovo@email.it');
  });

  test('telefono input is editable', async ({ page }) => {
    const main = page.getByRole('main');
    const input = main.getByText('Telefono').locator('..').locator('input');

    await input.fill('+39 333 1234567');
    await expect(input).toHaveValue('+39 333 1234567');
  });

  test('indirizzo input is editable', async ({ page }) => {
    const main = page.getByRole('main');
    const input = main.getByText('Indirizzo').locator('..').locator('input');

    await input.fill('Via Nuova 1, 20100 Milano');
    await expect(input).toHaveValue('Via Nuova 1, 20100 Milano');
  });
});
