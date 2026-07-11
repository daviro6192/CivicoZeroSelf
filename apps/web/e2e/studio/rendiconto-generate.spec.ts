import { test, expect } from '@playwright/test';

test.describe('rendiconto generate flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/finanze/rendiconto');
  });

  test('generate button is present in empty state', async ({ page }) => {
    const main = page.getByRole('main');
    const hasEmpty = await main
      .getByText('Nessun rendiconto per il')
      .isVisible({ timeout: 5000 })
      .catch(() => false);

    test.skip(!hasEmpty, 'a report already exists for this year, cannot test generate button');

    await expect(main.getByRole('button', { name: 'Genera rendiconto' })).toBeVisible();
  });

  test('generate button is disabled without building selection', () => {
    test.skip(true, 'building is auto-selected from seed data, cannot test disabled state without custom setup');
  });

  test('generate flow creates report via api', () => {
    test.skip(true, 'requires transactions for the previous year in seed data');
  });

  test('after generation, report summary is shown', () => {
    test.skip(true, 'requires transactions for the previous year in seed data');
  });

  test('draft actions appear for draft report', async ({ page }) => {
    const main = page.getByRole('main');
    const hasDraft = await main
      .getByText('bozza')
      .isVisible({ timeout: 5000 })
      .catch(() => false);

    test.skip(!hasDraft, 'no draft report available to test draft actions');

    await expect(main.getByRole('button', { name: 'PDF' })).toBeVisible();
    await expect(main.getByRole('button', { name: 'Approva' })).toBeVisible();
    await expect(main.getByRole('button', { name: 'Elimina' })).toBeVisible();
  });

  test('approve dialog opens when clicking approva', async ({ page }) => {
    const main = page.getByRole('main');
    const hasDraft = await main
      .getByText('bozza')
      .isVisible({ timeout: 5000 })
      .catch(() => false);

    test.skip(!hasDraft, 'no draft report available to test approve dialog');

    await main.getByRole('button', { name: 'Approva' }).click();
    await expect(page.getByText('Approva rendiconto')).toBeVisible();
    await expect(page.getByText('Assemblea')).toBeVisible();
  });

  test('delete dialog opens when clicking elimina', async ({ page }) => {
    const main = page.getByRole('main');
    const hasDraft = await main
      .getByText('bozza')
      .isVisible({ timeout: 5000 })
      .catch(() => false);

    test.skip(!hasDraft, 'no draft report available to test delete dialog');

    await main.getByRole('button', { name: 'Elimina' }).click();
    await expect(page.getByText('Eliminare il rendiconto?')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Annulla' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Elimina' })).toBeVisible();
  });
});
