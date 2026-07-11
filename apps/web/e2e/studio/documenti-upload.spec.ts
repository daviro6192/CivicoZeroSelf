import { test, expect } from '@playwright/test';
import path from 'node:path';

const TEST_PDF = path.resolve(__dirname, '../fixtures/test-document.pdf');

test.describe('documenti upload page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/documenti/upload');
  });

  test('page loads with heading', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Carica Documento' })).toBeVisible();
  });

  test('breadcrumb shows Documenti link', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('link', { name: 'Documenti' })).toBeVisible();
  });

  test('file select card is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Seleziona file')).toBeVisible();
  });

  test('file input accepts correct types', async ({ page }) => {
    const main = page.getByRole('main');
    const fileInput = main.locator('input[type="file"]');
    await expect(fileInput).toBeVisible();
    await expect(fileInput).toHaveAttribute('accept', '.pdf,.docx,.xlsx,.jpg,.jpeg,.png');
  });

  test('details card is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Dettagli documento')).toBeVisible();
  });

  test('name field is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByLabel('Nome')).toBeVisible();
  });

  test('name field has correct placeholder', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByPlaceholder('Es. Bilancio consuntivo 2025')).toBeVisible();
  });

  test('category selector is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Categoria')).toBeVisible();
  });

  test('building selector is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Immobile').first()).toBeVisible();
  });

  test('notes field is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByLabel('Note')).toBeVisible();
  });

  test('notes field has correct placeholder', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByPlaceholder('Aggiungi note opzionali...')).toBeVisible();
  });

  test('submit button is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Carica documento' })).toBeVisible();
  });

  test('cancel button is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Annulla' })).toBeVisible();
  });

  test('cancel button navigates back to list', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('button', { name: 'Annulla' }).click();
    await expect(page).toHaveURL(/\/studio\/documenti$/);
  });

  test('uploading a file shows file info and fills name', async ({ page }) => {
    const main = page.getByRole('main');
    const fileInput = main.locator('input[type="file"]');
    await fileInput.setInputFiles(TEST_PDF);
    await expect(main.getByText('test-document')).toBeVisible();
  });
});
