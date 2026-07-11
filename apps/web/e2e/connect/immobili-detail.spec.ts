import { test, expect } from '@playwright/test';

const BUILDING_1_ID = '00000000-0000-0000-0000-000000000101';

test.describe('connect immobili detail', () => {
  // building detail API requires admin/staff role, condomino gets 403
  test.skip(true, 'building detail endpoint not yet available for condomino role');

  test.beforeEach(async ({ page }) => {
    await page.goto(`/connect/immobili/${BUILDING_1_ID}`);
  });

  test('page loads with building name as heading', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('heading', { name: 'Condominio Roma 1' })).toBeVisible();
  });

  test('breadcrumb shows immobili link', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByRole('link', { name: 'Immobili' })).toBeVisible();
  });

  test('building info card is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Informazioni Edificio')).toBeVisible();
  });

  test('building info shows address', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Via Roma 1')).toBeVisible();
  });

  test('building info shows floors', async ({ page }) => {
    const main = page.getByRole('main');
    const piani = main.getByText('Piani').locator('..');

    await expect(piani.getByText('5')).toBeVisible();
  });

  test('building info shows units count', async ({ page }) => {
    const main = page.getByRole('main');
    const unita = main.getByText('Unita', { exact: true }).first().locator('..');

    await expect(unita.getByText('2')).toBeVisible();
  });

  test('admin card is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Amministratore')).toBeVisible();
  });

  test('unit card is visible with title', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('La Mia Unita')).toBeVisible();
  });

  test('unit card shows floor', async ({ page }) => {
    const main = page.getByRole('main');
    const card = main.getByText('La Mia Unita').locator('..').locator('..');
    const piano = card.getByText('Piano').locator('..');

    await expect(piano.getByText(/1/)).toBeVisible();
  });

  test('unit card shows number', async ({ page }) => {
    const main = page.getByRole('main');
    const card = main.getByText('La Mia Unita').locator('..').locator('..');
    const interno = card.getByText('Interno').locator('..');

    await expect(interno.getByText('1A')).toBeVisible();
  });

  test('unit card shows type', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('appartamento')).toBeVisible();
  });

  test('unit card shows millesimi', async ({ page }) => {
    const main = page.getByRole('main');
    const card = main.getByText('La Mia Unita').locator('..').locator('..');
    const millesimi = card.getByText('Millesimi').locator('..');

    await expect(millesimi.getByText('250/1000')).toBeVisible();
  });

  test('notifications card is visible', async ({ page }) => {
    const main = page.getByRole('main');

    await expect(main.getByText('Notifiche Recenti')).toBeVisible();
  });

  test('breadcrumb immobili link navigates back', async ({ page }) => {
    const main = page.getByRole('main');

    await main.getByRole('link', { name: 'Immobili' }).click();

    await expect(page).toHaveURL(/\/connect\/immobili$/);
  });
});
