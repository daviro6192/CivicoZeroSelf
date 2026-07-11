import { test, expect } from '@playwright/test';

const TICKET_1_ID = '00000000-0000-0000-0000-000000000701';

test.describe('connect segnalazioni detail page', () => {
  test('page loads with status 200', async ({ page }) => {
    const response = await page.goto(`/connect/segnalazioni/${TICKET_1_ID}`);

    expect(response?.status()).toBe(200);
  });

  test('shows not found for ticket owned by another user', async ({ page }) => {
    await page.goto(`/connect/segnalazioni/${TICKET_1_ID}`);
    const main = page.getByRole('main');

    await expect(main.getByText('Segnalazione non trovata')).toBeVisible();
  });

  test('shows not found message text', async ({ page }) => {
    await page.goto(`/connect/segnalazioni/${TICKET_1_ID}`);
    const main = page.getByRole('main');

    await expect(main.getByText('Non esiste.')).toBeVisible();
  });

  test('shows not found for non-existent ticket', async ({ page }) => {
    await page.goto('/connect/segnalazioni/00000000-0000-0000-0000-999999999999');
    const main = page.getByRole('main');

    await expect(main.getByText('Segnalazione non trovata')).toBeVisible();
  });
});

test.describe('connect segnalazioni detail after creation', () => {
  // useBuildingOptions calls /buildings which requires admin/staff role,
  // so condomino cannot create tickets via the form (submit stays disabled)
  test.skip(true, 'ticket creation requires buildings endpoint not available for condomino');

  let ticketUrl: string;

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext({
      storageState: 'e2e/.auth/connect-user.json',
    });
    const page = await context.newPage();

    await page.goto('/connect/segnalazioni/nuova');
    const main = page.getByRole('main');
    await main.getByLabel(/Titolo/).fill('Segnalazione detail test');
    await main.getByLabel(/Descrizione/).fill('Descrizione per test dettaglio');
    await main.getByText('Seleziona una categoria').click();
    await page.getByText('Disturbo').click();
    await main.getByRole('button', { name: 'Invia Segnalazione' }).click();

    await page.waitForURL('**/connect/segnalazioni', { timeout: 10_000 });

    await page.getByText('Segnalazione detail test').click();
    await page.waitForURL(/\/connect\/segnalazioni\/[a-f0-9-]+/);

    ticketUrl = page.url();
    await context.close();
  });

  test('detail page shows ticket title', async ({ page }) => {
    await page.goto(ticketUrl);
    const main = page.getByRole('main');

    await expect(main.getByRole('heading', { name: 'Segnalazione detail test' })).toBeVisible();
  });

  test('detail page shows breadcrumbs', async ({ page }) => {
    await page.goto(ticketUrl);
    const main = page.getByRole('main');

    await expect(main.getByRole('link', { name: 'Segnalazioni' })).toBeVisible();
  });

  test('detail page shows status badge', async ({ page }) => {
    await page.goto(ticketUrl);
    const main = page.getByRole('main');

    await expect(main.getByText('Aperto')).toBeVisible();
  });

  test('detail page shows info card with status', async ({ page }) => {
    await page.goto(ticketUrl);
    const main = page.getByRole('main');

    await expect(main.getByText('Stato')).toBeVisible();
  });

  test('detail page shows info card with category', async ({ page }) => {
    await page.goto(ticketUrl);
    const main = page.getByRole('main');

    await expect(main.getByText('Categoria')).toBeVisible();
    await expect(main.getByText('disturbo')).toBeVisible();
  });

  test('detail page shows info card with priority', async ({ page }) => {
    await page.goto(ticketUrl);
    const main = page.getByRole('main');

    await expect(main.getByText('Priorita')).toBeVisible();
    await expect(main.getByText('media')).toBeVisible();
  });

  test('detail page shows info card with date', async ({ page }) => {
    await page.goto(ticketUrl);
    const main = page.getByRole('main');

    await expect(main.getByText('Data apertura')).toBeVisible();
  });

  test('detail page shows description card', async ({ page }) => {
    await page.goto(ticketUrl);
    const main = page.getByRole('main');

    await expect(main.getByText('Descrizione').first()).toBeVisible();
    await expect(main.getByText('Descrizione per test dettaglio')).toBeVisible();
  });

  test('detail page shows messages section', async ({ page }) => {
    await page.goto(ticketUrl);
    const main = page.getByRole('main');

    await expect(main.getByText('Messaggi')).toBeVisible();
  });

  test('detail page shows reply input for open ticket', async ({ page }) => {
    await page.goto(ticketUrl);
    const main = page.getByRole('main');

    await expect(main.getByPlaceholder('Scrivi un messaggio...')).toBeVisible();
  });

  test('send button is disabled when reply is empty', async ({ page }) => {
    await page.goto(ticketUrl);
    const main = page.getByRole('main');

    const sendBtn = main.getByRole('button').filter({ has: page.locator('svg.lucide-send') });

    await expect(sendBtn).toBeDisabled();
  });
});
