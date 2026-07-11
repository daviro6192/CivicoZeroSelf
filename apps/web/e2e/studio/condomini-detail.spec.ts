import { test, expect } from '@playwright/test';

const CONDOMINO_1_ID = '00000000-0000-0000-0000-000000000301';

test.describe('condomini detail page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`/studio/condomini/${CONDOMINO_1_ID}`);
    await expect(page.getByRole('heading', { name: 'Mario Rossi', level: 1 })).toBeVisible();
  });

  test('page loads with condomino full name as heading', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Mario Rossi', level: 1 })).toBeVisible();
  });

  test('breadcrumb shows Condomini link', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('link', { name: 'Condomini' })).toBeVisible();
  });

  test('info card shows email', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('condomino@e2e.test')).toBeVisible();
  });

  test('info card shows phone number', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('3331111111')).toBeVisible();
  });

  test('info card shows building name', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Condominio Roma 1')).toBeVisible();
  });

  test('info card shows millesimi badge', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('millesimi')).toBeVisible();
  });

  test('rates table section is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Rate Condominiali')).toBeVisible();
  });

  test('rates table shows seed rate data', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Q1').first()).toBeVisible();
    await expect(main.getByText('Q2').first()).toBeVisible();
  });

  test('edit button is visible and links to edit page', async ({ page }) => {
    const main = page.getByRole('main');
    const editLink = main.getByRole('link', { name: 'Modifica' });
    await expect(editLink).toBeVisible();
    await expect(editLink).toHaveAttribute('href', `/studio/condomini/${CONDOMINO_1_ID}/modifica`);
  });

  test('delete button is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Elimina' })).toBeVisible();
  });

  test('send invite button is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Invia Invito' })).toBeVisible();
  });

  test('payment summary cards are visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Pagato')).toBeVisible();
    await expect(main.getByText('Da pagare')).toBeVisible();
  });
});
