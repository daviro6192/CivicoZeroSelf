import { test, expect } from '@playwright/test';
import path from 'node:path';

const VALID_CSV = path.resolve(__dirname, '../fixtures/condomini-import-valid.csv');
const INVALID_CSV = path.resolve(__dirname, '../fixtures/condomini-import-invalid.csv');

test.describe('condomini import wizard', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/condomini/import');
  });

  test('page loads with heading', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Import massivo condomini' })).toBeVisible();
  });

  test('breadcrumb shows Condomini link', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('link', { name: 'Condomini' })).toBeVisible();
  });

  test('step 1 upload card is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('1. Seleziona immobile e carica file')).toBeVisible();
  });

  test('building selector is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Immobile di destinazione')).toBeVisible();
  });

  test('file input accepts csv and xlsx', async ({ page }) => {
    const main = page.getByRole('main');
    const fileInput = main.locator('#import-file');
    await expect(fileInput).toBeVisible();
    await expect(fileInput).toHaveAttribute('accept', '.csv,.xlsx,.xls');
  });

  test('template download button is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Scarica' })).toBeVisible();
  });

  test('back to list button is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Torna alla lista' })).toBeVisible();
  });

  test('wizard navigation buttons are visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Indietro' })).toBeVisible();
    await expect(main.getByRole('button', { name: 'Avanti' })).toBeVisible();
  });

  test('avanti button is disabled without building and file', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Avanti' })).toBeDisabled();
  });

  test('uploading a valid csv shows file info', async ({ page }) => {
    const main = page.getByRole('main');
    const fileInput = main.locator('#import-file');
    await fileInput.setInputFiles(VALID_CSV);

    await expect(main.getByText(/2 righe rilevate/)).toBeVisible();
  });

  test('uploading an invalid csv still parses rows', async ({ page }) => {
    const main = page.getByRole('main');
    const fileInput = main.locator('#import-file');
    await fileInput.setInputFiles(INVALID_CSV);

    await expect(main.getByText(/2 righe rilevate/)).toBeVisible();
  });
});
