import { test, expect } from '@playwright/test';

const BUILDING_1_ID = '00000000-0000-0000-0000-000000000101';

test.describe('immobili detail unita tab', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`/studio/immobili/${BUILDING_1_ID}?tab=unita`);
  });

  test('unita tab content is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByPlaceholder('Cerca unita...')).toBeVisible();
  });

  test('table has expected column headers', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('columnheader', { name: 'Piano' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Int.' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Tipo' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Mq' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Condomino' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Millesimi' })).toBeVisible();
  });

  test('table shows unit 1A', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('1A')).toBeVisible();
  });

  test('table shows unit 1B', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('1B')).toBeVisible();
  });

  test('table shows unit type badge', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('appartamento').first()).toBeVisible();
  });

  test('table shows condomino name for assigned unit', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Mario Rossi')).toBeVisible();
  });

  test('nuova unita button is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('link', { name: 'Nuova Unita' })).toBeVisible();
  });

  test('nuova unita button links to create page', async ({ page }) => {
    const main = page.getByRole('main');
    const link = main.getByRole('link', { name: 'Nuova Unita' });
    await expect(link).toHaveAttribute('href', `/studio/immobili/${BUILDING_1_ID}/unita/nuova`);
  });
});
