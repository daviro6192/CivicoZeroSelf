import { test, expect } from '@playwright/test';

test.describe('comunicazioni list page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/comunicazioni');
  });

  test('page loads with heading visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Comunicazioni' })).toBeVisible();
  });

  test('page shows total communications count', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('5 comunicazioni inviate')).toBeVisible();
  });

  test('table has all expected column headers', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('columnheader', { name: 'Oggetto' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Destinatari' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Immobile' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Data Invio' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Allegati' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Stato' })).toBeVisible();
  });

  test('table shows seed communication subjects', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Convocazione Assemblea Ordinaria 15/01/2026')).toBeVisible();
    await expect(main.getByText('Sollecito pagamento rate arretrate')).toBeVisible();
  });

  test('table shows recipient count', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('4 destinatari').first()).toBeVisible();
  });

  test('table shows building name', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Condominio Via Roma 15').first()).toBeVisible();
  });

  test('table shows sent status badge', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Inviata').first()).toBeVisible();
  });

  test('search bar is visible with correct placeholder', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByPlaceholder('Cerca per oggetto...')).toBeVisible();
  });

  test('search filters table results', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByPlaceholder('Cerca per oggetto...').fill('Sollecito');
    await expect(main.getByText('Sollecito pagamento rate arretrate')).toBeVisible();
    await expect(main.getByText('Convocazione Assemblea Ordinaria 15/01/2026')).toBeHidden();
  });

  test('search with no results shows empty state', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByPlaceholder('Cerca per oggetto...').fill('OggettoInesistente999');
    await expect(main.getByText('Nessuna comunicazione')).toBeVisible();
  });

  test('building filter combobox is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Tutti gli immobili')).toBeVisible();
  });

  test('nuova comunicazione button is visible and links correctly', async ({ page }) => {
    const main = page.getByRole('main');
    const link = main.getByRole('link', { name: 'Nuova Comunicazione' });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', '/studio/comunicazioni/nuova');
  });
});
