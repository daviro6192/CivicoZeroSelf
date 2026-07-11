import { test, expect } from '@playwright/test';

test.describe('condomini create page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/condomini/nuovo');
  });

  test('page loads with heading', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Nuovo Condomino' })).toBeVisible();
  });

  test('breadcrumb shows Condomini link', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('link', { name: 'Condomini' })).toBeVisible();
  });

  test('form card shows Dati Anagrafici title', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Dati Anagrafici')).toBeVisible();
  });

  test('all personal fields are present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Nome').first()).toBeVisible();
    await expect(main.getByText('Cognome')).toBeVisible();
    await expect(main.getByText('Email').first()).toBeVisible();
    await expect(main.getByText('Telefono')).toBeVisible();
    await expect(main.getByText('Codice Fiscale')).toBeVisible();
  });

  test('building assignment section is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Assegnazione Immobile')).toBeVisible();
  });

  test('millesimi field is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Millesimi')).toBeVisible();
  });

  test('invite checkbox is present and checked by default', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Invia invito al condomino')).toBeVisible();
    const checkbox = main.locator('#sendInvite');
    await expect(checkbox).toBeChecked();
  });

  test('submit and cancel buttons are visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: /Salva e Invia Invito/ })).toBeVisible();
    await expect(main.getByRole('button', { name: 'Annulla' })).toBeVisible();
  });

  test('cancel button navigates back to list', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('button', { name: 'Annulla' }).click();
    await expect(page).toHaveURL(/\/studio\/condomini$/);
  });

  test('role selector has options', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Seleziona ruolo')).toBeVisible();
  });
});
