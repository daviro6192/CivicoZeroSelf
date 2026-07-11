import { test, expect } from '@playwright/test';

const TICKET_1_ID = '00000000-0000-0000-0000-000000000701';

test.describe('ticket detail page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`/studio/ticket/${TICKET_1_ID}`);
    await expect(page.getByRole('heading', { name: 'Rumore molesto piano 3', level: 1 })).toBeVisible();
  });

  test('page loads with ticket title as heading', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Rumore molesto piano 3', level: 1 })).toBeVisible();
  });

  test('breadcrumb shows Ticket link', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('link', { name: 'Ticket' })).toBeVisible();
  });

  test('back button is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Indietro' })).toBeVisible();
  });

  test('details card shows condomino name', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Condomino').first()).toBeVisible();
  });

  test('details card shows building name', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Immobile').first()).toBeVisible();
  });

  test('details card shows priority badge', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('media')).toBeVisible();
  });

  test('details card shows status badge', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Aperto')).toBeVisible();
  });

  test('details card shows opening date', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Data apertura').first()).toBeVisible();
  });

  test('description card is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Descrizione').first()).toBeVisible();
  });

  test('timeline card is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Cronologia')).toBeVisible();
  });

  test('reply card is visible with textarea', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Rispondi')).toBeVisible();
    await expect(main.getByPlaceholder('Scrivi una risposta...')).toBeVisible();
  });

  test('send button is disabled when reply is empty', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Invia' })).toBeDisabled();
  });

  test('send button enables when reply has text', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByPlaceholder('Scrivi una risposta...').fill('Test risposta');
    await expect(main.getByRole('button', { name: 'Invia' })).toBeEnabled();
  });

  test('actions card is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Azioni')).toBeVisible();
  });

  test('back button navigates to ticket list', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('button', { name: 'Indietro' }).click();
    await expect(page).toHaveURL(/\/studio\/ticket$/);
  });
});
