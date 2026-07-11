import { test, expect } from '@playwright/test';

const BUILDING_1_ID = '00000000-0000-0000-0000-000000000101';

test.describe('immobili unita create page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`/studio/immobili/${BUILDING_1_ID}/unita/nuova`);
  });

  test('page loads with heading', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Nuova Unita' })).toBeVisible();
  });

  test('breadcrumb shows Immobili link', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('link', { name: 'Immobili' })).toBeVisible();
  });

  test('dati unita section is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Dati Unita')).toBeVisible();
  });

  test('dati catastali section is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Dati Catastali')).toBeVisible();
  });

  test('required fields are present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByLabel('Piano')).toBeVisible();
    await expect(main.getByLabel('Interno')).toBeVisible();
    await expect(main.getByLabel('Superficie (mq)')).toBeVisible();
    await expect(main.getByLabel('Millesimi')).toBeVisible();
  });

  test('optional catastali fields are present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByLabel('Foglio')).toBeVisible();
    await expect(main.getByLabel('Particella')).toBeVisible();
    await expect(main.getByLabel('Subalterno')).toBeVisible();
    await expect(main.getByLabel('Categoria')).toBeVisible();
    await expect(main.getByLabel('Rendita Catastale')).toBeVisible();
  });

  test('tipo selector is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Tipo').first()).toBeVisible();
  });

  test('submit and cancel buttons are visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Crea Unita' })).toBeVisible();
    await expect(main.getByRole('button', { name: 'Annulla' })).toBeVisible();
  });

  test('cancel button navigates back to building detail', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('button', { name: 'Annulla' }).click();
    await expect(page).toHaveURL(new RegExp(`/studio/immobili/${BUILDING_1_ID}$`));
  });
});
