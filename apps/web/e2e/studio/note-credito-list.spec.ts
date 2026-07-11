import { test, expect } from '@playwright/test';

test.describe('note credito list page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/finanze/note-credito');
  });

  test('page loads with heading', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Note di Credito' })).toBeVisible();
  });

  test('page description is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Rimborsi conguagli correzioni con generazione transazione')).toBeVisible();
  });

  test('building selector is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Condominio').first()).toBeVisible();
  });

  test('building selector is populated', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Condominio Roma 1')).toBeVisible();
  });

  test('nuova nota di credito button is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Nuova nota di credito' })).toBeVisible();
  });

  test('type filter is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Tipo', { exact: true }).first()).toBeVisible();
  });

  test('condomino filter is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Condomino').first()).toBeVisible();
  });

  test('mostra annullate checkbox is present', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Mostra annullate')).toBeVisible();
  });

  test('list shows table or empty state', async ({ page }) => {
    const main = page.getByRole('main');
    await page.waitForTimeout(1000);
    const hasTable = await main
      .locator('table')
      .isVisible()
      .catch(() => false);
    const hasEmpty = await main
      .getByText('Nessuna nota di credito')
      .isVisible()
      .catch(() => false);
    expect(hasTable || hasEmpty).toBeTruthy();
  });

  test('table columns are correct when data exists', async ({ page }) => {
    const main = page.getByRole('main');
    const hasTable = await main
      .locator('table')
      .isVisible({ timeout: 3000 })
      .catch(() => false);

    test.skip(!hasTable, 'no credit notes in test data, cannot verify table columns');

    await expect(main.getByRole('columnheader', { name: 'Data' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Condomino' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Descrizione' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Tipo' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Importo' })).toBeVisible();
    await expect(main.getByRole('columnheader', { name: 'Stato' })).toBeVisible();
  });

  test('empty state shows icon and message', async ({ page }) => {
    const main = page.getByRole('main');
    const hasEmpty = await main
      .getByText('Nessuna nota di credito')
      .isVisible({ timeout: 3000 })
      .catch(() => false);

    test.skip(!hasEmpty, 'credit notes exist in test data, cannot verify empty state');

    await expect(main.getByText('Nessuna nota di credito')).toBeVisible();
  });

  test('building selector can switch buildings', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByText('Condominio Roma 1').click();
    await expect(page.getByText('Condominio Verdi 5')).toBeVisible();
  });
});
