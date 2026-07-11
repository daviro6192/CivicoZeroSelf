import { test, expect } from '@playwright/test';

test.describe('fornitori create page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/fornitori/nuovo');
  });

  test('page loads with heading', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Nuovo Fornitore' })).toBeVisible();
  });

  test('breadcrumb shows Fornitori link', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('link', { name: 'Fornitori' })).toBeVisible();
  });

  test('ragione sociale field is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByPlaceholder('Es. Idraulica Rossi S.r.l.')).toBeVisible();
  });

  test('referente field is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByPlaceholder('Nome e cognome')).toBeVisible();
  });

  test('email field is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByPlaceholder('info@azienda.it')).toBeVisible();
  });

  test('phone field is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByPlaceholder('+39 02 1234567')).toBeVisible();
  });

  test('piva field is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByPlaceholder('12345678901')).toBeVisible();
  });

  test('iban field is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByPlaceholder('IT60X0542811101000000123456')).toBeVisible();
  });

  test('address field is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByPlaceholder('Via, numero civico, CAP, Citta')).toBeVisible();
  });

  test('category selector is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Categoria').first()).toBeVisible();
  });

  test('building selector is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Immobili collegati')).toBeVisible();
  });

  test('submit button is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Salva Fornitore' })).toBeVisible();
  });

  test('cancel button is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Annulla' })).toBeVisible();
  });

  test('cancel button navigates back to list', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('button', { name: 'Annulla' }).click();
    await expect(page).toHaveURL(/\/studio\/fornitori$/);
  });

  test('ragione sociale field is required', async ({ page }) => {
    const main = page.getByRole('main');
    const input = main.getByPlaceholder('Es. Idraulica Rossi S.r.l.');
    await expect(input).toHaveAttribute('required', '');
  });

  test('referente field is required', async ({ page }) => {
    const main = page.getByRole('main');
    const input = main.getByPlaceholder('Nome e cognome');
    await expect(input).toHaveAttribute('required', '');
  });

  test('email field is required', async ({ page }) => {
    const main = page.getByRole('main');
    const input = main.getByPlaceholder('info@azienda.it');
    await expect(input).toHaveAttribute('required', '');
  });

  test('phone field is required', async ({ page }) => {
    const main = page.getByRole('main');
    const input = main.getByPlaceholder('+39 02 1234567');
    await expect(input).toHaveAttribute('required', '');
  });

  test('piva field is required', async ({ page }) => {
    const main = page.getByRole('main');
    const input = main.getByPlaceholder('12345678901');
    await expect(input).toHaveAttribute('required', '');
  });
});
