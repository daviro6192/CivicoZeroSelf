import { test, expect } from '@playwright/test';

const SUPPLIER_1_ID = '00000000-0000-0000-0000-000000000401';

test.describe('fornitori detail page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`/studio/fornitori/${SUPPLIER_1_ID}`);
    await expect(page.getByRole('heading', { name: 'Idraulica Pronto Intervento', level: 1 })).toBeVisible();
  });

  test('page loads with supplier company as heading', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Idraulica Pronto Intervento', level: 1 })).toBeVisible();
  });

  test('breadcrumb shows Fornitori link', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('link', { name: 'Fornitori' })).toBeVisible();
  });

  test('category badge is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('idraulica').first()).toBeVisible();
  });

  test('rating is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('4.5')).toBeVisible();
  });

  test('jobs completed count is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText(/manutenzioni completate/)).toBeVisible();
  });

  test('tabs are visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('tab', { name: 'Anagrafica' })).toBeVisible();
    await expect(main.getByRole('tab', { name: 'Manutenzioni' })).toBeVisible();
    await expect(main.getByRole('tab', { name: 'Pagamenti' })).toBeVisible();
  });

  test('anagrafica tab shows supplier info fields', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Ragione Sociale')).toBeVisible();
    await expect(main.getByText('Referente')).toBeVisible();
    await expect(main.getByText('Email').first()).toBeVisible();
    await expect(main.getByText('Telefono')).toBeVisible();
    await expect(main.getByText('P.IVA')).toBeVisible();
    await expect(main.getByText('Categoria').first()).toBeVisible();
  });

  test('manutenzioni tab is clickable', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('tab', { name: 'Manutenzioni' }).click();
    await expect(main.getByRole('tab', { name: 'Manutenzioni' })).toHaveAttribute('data-state', 'active');
  });

  test('pagamenti tab is clickable', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('tab', { name: 'Pagamenti' }).click();
    await expect(main.getByRole('tab', { name: 'Pagamenti' })).toHaveAttribute('data-state', 'active');
  });

  test('pagamenti tab shows fatture heading', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('tab', { name: 'Pagamenti' }).click();
    await expect(main.getByText('Fatture')).toBeVisible();
  });

  test('edit button is visible and links to edit page', async ({ page }) => {
    const main = page.getByRole('main');
    const editLink = main.getByRole('link', { name: 'Modifica' });
    await expect(editLink).toBeVisible();
    await expect(editLink).toHaveAttribute('href', `/studio/fornitori/${SUPPLIER_1_ID}/modifica`);
  });

  test('delete button is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Elimina' })).toBeVisible();
  });
});
