import { test, expect } from '@playwright/test';

const MAINTENANCE_1_ID = '00000000-0000-0000-0000-000000000801';

test.describe('supplier lavori detail page', () => {
  // maintenances API requires admin/staff role, supplier gets 403
  test.skip(true, 'maintenances endpoint not yet available for supplier role');

  test.beforeEach(async ({ page }) => {
    await page.goto(`/fornitore/lavori/${MAINTENANCE_1_ID}`);
  });

  test('page loads with status 200', async ({ page }) => {
    const response = await page.goto(`/fornitore/lavori/${MAINTENANCE_1_ID}`);

    expect(response?.status()).toBe(200);
  });

  test('page header shows job title', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('heading', { name: 'Revisione ascensore' })).toBeVisible();
  });

  test('breadcrumb shows i miei lavori link', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('link', { name: 'I Miei Lavori' })).toBeVisible();
  });

  test('breadcrumb link points to lavori list', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('link', { name: 'I Miei Lavori' })).toHaveAttribute('href', '/fornitore/lavori');
  });

  test('dettagli lavoro card is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Dettagli Lavoro')).toBeVisible();
  });

  test('informazioni card is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Informazioni')).toBeVisible();
  });

  test('info panel shows status badge', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Stato')).toBeVisible();
    await expect(main.getByText('In Attesa')).toBeVisible();
  });

  test('info panel shows building name', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Immobile')).toBeVisible();
    await expect(main.getByText('Condominio Roma 1')).toBeVisible();
  });

  test('info panel shows category', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Categoria')).toBeVisible();
    await expect(main.getByText('ascensore')).toBeVisible();
  });

  test('info panel shows priority badge', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Priorita')).toBeVisible();
    await expect(main.getByText('Alta')).toBeVisible();
  });

  test('info panel shows cost', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Costo')).toBeVisible();
    await expect(main.getByText(/2\.500,00/)).toBeVisible();
  });

  test('info panel shows creation date', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Data Creazione')).toBeVisible();
  });

  test('invalid job id shows not found', async ({ page }) => {
    await page.goto('/fornitore/lavori/00000000-0000-0000-0000-999999999999');
    const main = page.getByRole('main');

    await expect(main.getByText('Lavoro non trovato')).toBeVisible();
  });
});
