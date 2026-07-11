import { test, expect } from '@playwright/test';

const CONDOMINO_1_ID = '00000000-0000-0000-0000-000000000301';

test.describe('condomini edit page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`/studio/condomini/${CONDOMINO_1_ID}/modifica`);
  });

  test('page loads with heading', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Modifica Condomino' })).toBeVisible();
  });

  test('breadcrumb shows navigation chain', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('link', { name: 'Condomini' })).toBeVisible();
    await expect(main.getByRole('heading', { name: 'Modifica Condomino' })).toBeVisible();
  });

  test('form is pre-filled with first name', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.locator('input[value="Mario"]')).toBeVisible();
  });

  test('form is pre-filled with last name', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.locator('input[value="Rossi"]')).toBeVisible();
  });

  test('phone field is pre-filled', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.locator('input[value="3331111111"]')).toBeVisible();
  });

  test('codice fiscale field is pre-filled', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.locator('input[value="RSSMRA80A01H501X"]')).toBeVisible();
  });

  test('save button is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Salva Modifiche' })).toBeVisible();
  });

  test('cancel button is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Annulla' })).toBeVisible();
  });

  test('cancel button navigates back to detail', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('button', { name: 'Annulla' }).click();
    await expect(page).toHaveURL(new RegExp(`/studio/condomini/${CONDOMINO_1_ID}$`));
  });

  test('building selector is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Immobile')).toBeVisible();
  });
});
