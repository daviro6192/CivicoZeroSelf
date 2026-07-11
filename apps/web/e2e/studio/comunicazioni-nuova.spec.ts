import { test, expect } from '@playwright/test';

test.describe('comunicazioni create page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/comunicazioni/nuova');
  });

  test('page loads with heading visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Nuova Comunicazione' })).toBeVisible();
  });

  test('breadcrumb shows Comunicazioni link', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('link', { name: 'Comunicazioni' })).toBeVisible();
  });

  test('recipient picker card is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Destinatari').first()).toBeVisible();
  });

  test('building filter in recipient picker is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Filtra per immobile')).toBeVisible();
  });

  test('available recipients section is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Disponibili in pagina')).toBeVisible();
  });

  test('selected recipients section is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText(/Selezionati/)).toBeVisible();
  });

  test('selected recipients starts empty', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Nessun destinatario')).toBeVisible();
  });

  test('content card is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Contenuto')).toBeVisible();
  });

  test('subject input is visible with correct placeholder', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByPlaceholder('Oggetto della comunicazione')).toBeVisible();
  });

  test('message textarea is visible with correct placeholder', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByPlaceholder('Scrivi il contenuto della comunicazione...')).toBeVisible();
  });

  test('annulla button is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Annulla' })).toBeVisible();
  });

  test('salva bozza button is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Salva Bozza' })).toBeVisible();
  });

  test('invia button is visible and shows 0 recipients', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Invia a 0 destinatari' })).toBeVisible();
  });

  test('invia button is disabled when no recipients selected', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Invia a 0 destinatari' })).toBeDisabled();
  });

  test('subject and body fields are editable', async ({ page }) => {
    const main = page.getByRole('main');
    const subjectInput = main.getByPlaceholder('Oggetto della comunicazione');
    await subjectInput.fill('Test oggetto');
    await expect(subjectInput).toHaveValue('Test oggetto');

    const bodyInput = main.getByPlaceholder('Scrivi il contenuto della comunicazione...');
    await bodyInput.fill('Test messaggio');
    await expect(bodyInput).toHaveValue('Test messaggio');
  });

  test('aggiungi tutti button is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Aggiungi tutti')).toBeVisible();
  });
});
