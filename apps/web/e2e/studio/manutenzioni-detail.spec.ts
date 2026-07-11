import { test, expect } from '@playwright/test';

const MAINTENANCE_1_ID = '00000000-0000-0000-0000-000000000801';

test.describe('manutenzioni detail page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`/studio/manutenzioni/${MAINTENANCE_1_ID}`);
    await expect(page.getByRole('heading', { name: 'Revisione ascensore', level: 1 })).toBeVisible();
  });

  test('page loads with maintenance title as heading', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Revisione ascensore', level: 1 })).toBeVisible();
  });

  test('breadcrumb shows Manutenzioni link', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('link', { name: 'Manutenzioni' })).toBeVisible();
  });

  test('info card shows building name', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Immobile').first()).toBeVisible();
  });

  test('info card shows priority badge', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('alta')).toBeVisible();
  });

  test('info card shows status badge', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('In Attesa').first()).toBeVisible();
  });

  test('info card shows cost', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText(/2[\.\s]?500/)).toBeVisible();
  });

  test('description card is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Descrizione').first()).toBeVisible();
  });

  test('cost detail card is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Dettaglio Costi')).toBeVisible();
  });

  test('cost detail shows labor cost', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Costo Manodopera')).toBeVisible();
  });

  test('cost detail shows material cost', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Costo Materiali')).toBeVisible();
  });

  test('cost detail shows iva', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('IVA (22%)')).toBeVisible();
  });

  test('cost detail shows total', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Totale')).toBeVisible();
  });

  test('timeline card is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Cronologia')).toBeVisible();
  });

  test('status transition card is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Stato').first()).toBeVisible();
  });

  test('status card shows current status', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Attuale:')).toBeVisible();
  });

  test('status card shows available actions for in_attesa', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Azioni disponibili')).toBeVisible();
    await expect(main.getByRole('button', { name: /Programma/ })).toBeVisible();
    await expect(main.getByRole('button', { name: /Avvia/ })).toBeVisible();
  });

  test('edit button is visible and links to edit page', async ({ page }) => {
    const main = page.getByRole('main');
    const editLink = main.getByRole('link', { name: 'Modifica' });
    await expect(editLink).toBeVisible();
    await expect(editLink).toHaveAttribute('href', `/studio/manutenzioni/${MAINTENANCE_1_ID}/modifica`);
  });

  test('delete button is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Elimina' })).toBeVisible();
  });
});
