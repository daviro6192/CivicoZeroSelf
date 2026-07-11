import { test, expect } from '@playwright/test';

const BUILDING_1_ID = '00000000-0000-0000-0000-000000000101';

test.describe('immobili detail page and tabs', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`/studio/immobili/${BUILDING_1_ID}`);
    await expect(page.getByRole('heading', { name: 'Condominio Roma 1', level: 1 })).toBeVisible();
  });

  test('page loads with building name as heading', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Condominio Roma 1', level: 1 })).toBeVisible();
  });

  test('breadcrumb shows Immobili link', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('link', { name: 'Immobili' })).toBeVisible();
  });

  test('summary card shows building name', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Condominio Roma 1').first()).toBeVisible();
  });

  test('summary card shows address', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Via Roma 1').first()).toBeVisible();
  });

  test('summary card shows units count badge', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText(/\d+ unita/)).toBeVisible();
  });

  test('edit button is visible and links to edit page', async ({ page }) => {
    const main = page.getByRole('main');
    const editLink = main.getByRole('link', { name: 'Modifica' });
    await expect(editLink).toBeVisible();
    await expect(editLink).toHaveAttribute('href', `/studio/immobili/${BUILDING_1_ID}/modifica`);
  });

  test('delete button is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Elimina' })).toBeVisible();
  });

  test('all tabs are visible', async ({ page }) => {
    const main = page.getByRole('main');
    const tabs = [
      'Panoramica',
      'Condomini',
      'Unita',
      'Finanze',
      'Fornitori',
      'Ticket',
      'Manutenzioni',
      'Assemblee',
      'Documenti',
    ];
    for (const tab of tabs) {
      await expect(main.getByRole('button', { name: tab, exact: true })).toBeVisible();
    }
  });

  test('default tab is panoramica', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Anagrafica')).toBeVisible();
    await expect(main.getByText('Attivita Recente')).toBeVisible();
  });

  test('panoramica shows overview stats', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Unita').first()).toBeVisible();
    await expect(main.getByText('Condomini').first()).toBeVisible();
    await expect(main.getByText('Saldo').first()).toBeVisible();
  });

  test('panoramica shows anagrafica card with address', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Indirizzo')).toBeVisible();
    await expect(main.getByText('Via Roma 1').first()).toBeVisible();
  });

  test('clicking condomini tab changes content', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('button', { name: 'Condomini', exact: true }).click();
    await expect(main.getByPlaceholder('Cerca condomino...')).toBeVisible();
  });

  test('clicking unita tab changes content', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('button', { name: 'Unita', exact: true }).click();
    await expect(main.getByPlaceholder('Cerca unita...')).toBeVisible();
  });

  test('clicking finanze tab changes content', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('button', { name: 'Finanze', exact: true }).click();
    await expect(main.getByText('Saldo Cassa')).toBeVisible();
  });

  test('clicking fornitori tab changes content', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('button', { name: 'Fornitori', exact: true }).click();
    await expect(main.getByPlaceholder('Cerca fornitore...')).toBeVisible();
  });

  test('clicking ticket tab changes content', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('button', { name: 'Ticket', exact: true }).click();
    await expect(main.getByPlaceholder('Cerca ticket...')).toBeVisible();
  });

  test('clicking manutenzioni tab changes content', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('button', { name: 'Manutenzioni', exact: true }).click();
    await expect(main.getByPlaceholder('Cerca manutenzione...')).toBeVisible();
  });

  test('clicking assemblee tab changes content', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('button', { name: 'Assemblee', exact: true }).click();
    await expect(main.getByPlaceholder('Cerca assemblea...')).toBeVisible();
  });

  test('tab param in url sets active tab', async ({ page }) => {
    await page.goto(`/studio/immobili/${BUILDING_1_ID}?tab=finanze`);
    const main = page.getByRole('main');
    await expect(main.getByText('Saldo Cassa')).toBeVisible();
  });
});
