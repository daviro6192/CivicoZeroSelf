import { test, expect } from '@playwright/test';

test.describe('note credito create dialog', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/finanze/note-credito');
    const main = page.getByRole('main');
    await main.getByRole('button', { name: 'Nuova nota di credito' }).click();
    await expect(page.getByRole('heading', { name: 'Nuova nota di credito' })).toBeVisible();
  });

  test('dialog opens with title and description', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Nuova nota di credito' })).toBeVisible();
    await expect(
      page.getByText('Genera automaticamente una transazione in entrata e aggiorna la rata se collegata'),
    ).toBeVisible();
  });

  test('condomino selector is present', async ({ page }) => {
    await expect(page.getByText('Seleziona condomino')).toBeVisible();
  });

  test('type selector is present with default value', async ({ page }) => {
    await expect(page.getByText('Rimborso')).toBeVisible();
  });

  test('amount field is present', async ({ page }) => {
    await expect(page.getByLabel('Importo')).toBeVisible();
    await expect(page.getByPlaceholder('0.00')).toBeVisible();
  });

  test('description field is present', async ({ page }) => {
    await expect(page.getByLabel('Descrizione')).toBeVisible();
    await expect(page.getByPlaceholder('Motivazione (min. 5 caratteri)')).toBeVisible();
  });

  test('annulla button is present', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Annulla' })).toBeVisible();
  });

  test('crea button is present and initially disabled', async ({ page }) => {
    const creaButton = page.getByRole('button', { name: 'Crea' });
    await expect(creaButton).toBeVisible();
    await expect(creaButton).toBeDisabled();
  });

  test('annulla button closes the dialog', async ({ page }) => {
    await page.getByRole('button', { name: 'Annulla' }).click();
    await expect(page.getByText('Genera automaticamente una transazione in entrata')).not.toBeVisible();
  });

  test('crea button stays disabled with incomplete form', async ({ page }) => {
    await page.getByPlaceholder('0.00').fill('50');
    const creaButton = page.getByRole('button', { name: 'Crea' });
    await expect(creaButton).toBeDisabled();
  });

  test('submit creates note with valid data', () => {
    test.skip(true, 'requires condomini in seed data linked to the building, skipping to avoid flaky test');
  });
});
