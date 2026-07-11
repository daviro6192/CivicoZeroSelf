import { test, expect } from '@playwright/test';

test.describe('studio subscription page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/abbonamento');
  });

  test('page loads with status 200', async ({ page }) => {
    const response = await page.goto('/studio/abbonamento');

    expect(response?.status()).toBe(200);
  });

  test('page heading is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Abbonamento' })).toBeVisible();
  });

  test('page description is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Gestisci il tuo piano e i pagamenti')).toBeVisible();
  });

  test('current plan card shows pro plan', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Pro' }).first()).toBeVisible();
    await expect(main.getByText('Attivo')).toBeVisible();
  });

  test('current plan card shows price and renewal date', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText(/EUR 29,00 \/ mese/).first()).toBeVisible();
    await expect(main.getByText('Prossimo rinnovo: 01/04/2026')).toBeVisible();
  });

  test('freemium plan card is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Freemium').first()).toBeVisible();
    await expect(main.getByText('Gratuito per sempre')).toBeVisible();
  });

  test('pro plan card shows current plan badge', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Piano Attuale').first()).toBeVisible();
  });

  test('plan feature list is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Fino a 3 immobili').first()).toBeVisible();
    await expect(main.getByText('Immobili illimitati').first()).toBeVisible();
    await expect(main.getByText('Finanza completa').first()).toBeVisible();
  });

  test('downgrade button is visible for freemium plan', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Downgrade a Freemium' })).toBeVisible();
  });

  test('current plan button is disabled', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Piano Attuale' })).toBeDisabled();
  });

  test('payment method card is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Metodo di Pagamento')).toBeVisible();
    await expect(main.getByText('Visa **** **** **** 4242')).toBeVisible();
    await expect(main.getByText('Scade 12/28')).toBeVisible();
  });

  test('payment method edit button is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Modifica' })).toBeVisible();
  });

  test('billing history card is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Storico Fatturazione')).toBeVisible();
  });

  test('billing history table has correct headers', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('columnheader', { name: 'Data' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Importo' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Stato' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Fattura' })).toBeVisible();
  });

  test('billing history shows invoice entries', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('INV-2026-003')).toBeVisible();
    await expect(main.getByText('INV-2026-002')).toBeVisible();
    await expect(main.getByText('INV-2026-001')).toBeVisible();
    await expect(main.getByText('INV-2025-012')).toBeVisible();
  });

  test('billing history shows payment status', async ({ page }) => {
    const main = page.getByRole('main');
    const rows = main.getByRole('row');

    await expect(rows).toHaveCount(5);
  });
});
