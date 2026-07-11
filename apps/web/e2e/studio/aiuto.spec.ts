import { test, expect } from '@playwright/test';

test.describe('studio help page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/aiuto');
  });

  test('page loads with status 200', async ({ page }) => {
    const response = await page.goto('/studio/aiuto');

    expect(response?.status()).toBe(200);
  });

  test('page heading is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Aiuto' })).toBeVisible();
  });

  test('page description is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Guide, FAQ e supporto per utilizzare al meglio la piattaforma')).toBeVisible();
  });

  test('search bar is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByPlaceholder('Cerca nelle guide e FAQ...')).toBeVisible();
  });

  test('guides section heading is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Guide Rapide' })).toBeVisible();
  });

  test('all guide cards are visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Primi Passi')).toBeVisible();
    await expect(main.getByText('Gestire Immobili')).toBeVisible();
    await expect(main.getByText('Finanza')).toBeVisible();
    await expect(main.getByText('Assemblee').first()).toBeVisible();
  });

  test('guide descriptions are visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(
      main.getByText('Scopri come configurare il tuo studio e iniziare a gestire i condomini.'),
    ).toBeVisible();
  });

  test('faq section heading is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Domande Frequenti' })).toBeVisible();
  });

  test('all faq questions are visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Come posso aggiungere un nuovo immobile?')).toBeVisible();
    await expect(main.getByText('Come funziona il sistema di ticketing?')).toBeVisible();
    await expect(main.getByText('Quali sono le differenze tra il piano Freemium e Pro?')).toBeVisible();
    await expect(main.getByText('Come posso inviare comunicazioni ai condomini?')).toBeVisible();
    await expect(main.getByText('Come funzionano gli strumenti AI?')).toBeVisible();
    await expect(main.getByText('Posso esportare i dati del mio studio?')).toBeVisible();
  });

  test('clicking a faq expands its answer', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByText('Come posso aggiungere un nuovo immobile?').click();

    await expect(main.getByText('Vai nella sezione "Immobili" dal menu laterale')).toBeVisible();
  });

  test('clicking an expanded faq collapses it', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByText('Come posso aggiungere un nuovo immobile?').click();
    await expect(main.getByText('Vai nella sezione "Immobili" dal menu laterale')).toBeVisible();

    await main.getByText('Come posso aggiungere un nuovo immobile?').click();
    await expect(main.getByText('Vai nella sezione "Immobili" dal menu laterale')).not.toBeVisible();
  });

  test('clicking a different faq closes the previous one', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByText('Come posso aggiungere un nuovo immobile?').click();
    await expect(main.getByText('Vai nella sezione "Immobili" dal menu laterale')).toBeVisible();

    await main.getByText('Come funziona il sistema di ticketing?').click();
    await expect(main.getByText('Vai nella sezione "Immobili" dal menu laterale')).not.toBeVisible();
    await expect(main.getByText('I condomini possono aprire ticket dal portale Connect')).toBeVisible();
  });

  test('search filters guides', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByPlaceholder('Cerca nelle guide e FAQ...').fill('Finanza');

    await expect(main.getByText('Finanza')).toBeVisible();
    await expect(main.getByText('Primi Passi')).not.toBeVisible();
  });

  test('search filters faqs', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByPlaceholder('Cerca nelle guide e FAQ...').fill('ticketing');

    await expect(main.getByText('Come funziona il sistema di ticketing?')).toBeVisible();
    await expect(main.getByText('Come posso aggiungere un nuovo immobile?')).not.toBeVisible();
  });

  test('search with no results shows empty message', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByPlaceholder('Cerca nelle guide e FAQ...').fill('xyznonexistent');

    await expect(main.getByText('Nessun risultato trovato per "xyznonexistent"')).toBeVisible();
  });

  test('contact section heading is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Contattaci' })).toBeVisible();
  });

  test('contact section shows support text', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Non hai trovato quello che cercavi?')).toBeVisible();
  });

  test('contact email is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('link', { name: 'supporto@civicozero.app' })).toBeVisible();
  });

  test('contact phone is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('link', { name: '+39 02 1234 5678' })).toBeVisible();
  });
});
