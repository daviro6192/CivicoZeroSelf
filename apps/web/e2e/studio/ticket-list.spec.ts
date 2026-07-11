import { test, expect } from '@playwright/test';

const TICKET_1_ID = '00000000-0000-0000-0000-000000000701';

test.describe('ticket list page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/ticket');
  });

  test('page loads with heading visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Ticket', exact: true })).toBeVisible();
  });

  test('page shows total ticket count', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText(/\d+ ticket totali/)).toBeVisible();
  });

  test('table has all expected column headers', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('columnheader', { name: 'ID' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Titolo' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Condomino' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Immobile' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Categoria' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Priorita' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Stato' })).toBeVisible();
  });

  test('table shows seed ticket title', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Rumore molesto piano 3')).toBeVisible();
  });

  test('table shows priority badge for seed ticket', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('media')).toBeVisible();
  });

  test('table shows status badge for seed ticket', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Aperto').first()).toBeVisible();
  });

  test('search bar is visible with correct placeholder', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByPlaceholder('Cerca ticket...')).toBeVisible();
  });

  test('search filters table results', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByPlaceholder('Cerca ticket...').fill('Rumore');
    await expect(main.getByText('Rumore molesto piano 3')).toBeVisible();
  });

  test('search with no results shows empty state', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByPlaceholder('Cerca ticket...').fill('TicketInesistente999');
    await expect(main.getByText('Nessun ticket trovato')).toBeVisible();
  });

  test('status filter combobox is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Tutti gli stati')).toBeVisible();
  });

  test('building filter combobox is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Tutti gli immobili')).toBeVisible();
  });

  test('clicking row navigates to ticket detail', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByText('Rumore molesto piano 3').click();
    await expect(page).toHaveURL(new RegExp(`/studio/ticket/${TICKET_1_ID}`));
  });
});
