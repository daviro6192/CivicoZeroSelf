import { test, expect } from '@playwright/test';

const BUILDING_1_ID = '00000000-0000-0000-0000-000000000101';

test.describe('immobili detail condomini tab', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`/studio/immobili/${BUILDING_1_ID}?tab=condomini`);
  });

  test('condomini tab content is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByPlaceholder('Cerca condomino...')).toBeVisible();
  });

  test('table has expected column headers', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('columnheader', { name: 'Condomino' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Email' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Millesimi' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Stato' })).toBeVisible();
  });

  test('table shows condomino Mario Rossi', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Mario Rossi')).toBeVisible();
  });

  test('table shows condomino email', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('condomino@e2e.test')).toBeVisible();
  });

  test('table shows status badge', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Regolare').first()).toBeVisible();
  });

  test('esporta pdf button is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Esporta PDF' })).toBeVisible();
  });

  test('nuovo condomino button is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('link', { name: 'Nuovo Condomino' })).toBeVisible();
  });

  test('nuovo condomino button links to create page with buildingId', async ({ page }) => {
    const main = page.getByRole('main');
    const link = main.getByRole('link', { name: 'Nuovo Condomino' });
    await expect(link).toHaveAttribute('href', `/studio/condomini/nuovo?buildingId=${BUILDING_1_ID}`);
  });
});
