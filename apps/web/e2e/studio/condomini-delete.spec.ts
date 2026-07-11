import { test, expect } from '@playwright/test';
import { resetDatabase } from '../helpers/db';

const CONDOMINO_1_ID = '00000000-0000-0000-0000-000000000301';

test.describe.configure({ mode: 'serial' });

test.describe('condomini delete', () => {
  test.beforeAll(() => {
    resetDatabase();
  });

  test('clicking delete shows browser confirm dialog', async ({ page }) => {
    await page.goto(`/studio/condomini/${CONDOMINO_1_ID}`);
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Mario Rossi', level: 1 })).toBeVisible();

    page.once('dialog', (dialog) => {
      expect(dialog.type()).toBe('confirm');
      expect(dialog.message()).toContain('eliminare');
      void dialog.dismiss();
    });

    await main.getByRole('button', { name: 'Elimina' }).click();
  });

  test('dismissing confirm dialog does not delete condomino', async ({ page }) => {
    await page.goto(`/studio/condomini/${CONDOMINO_1_ID}`);
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Mario Rossi', level: 1 })).toBeVisible();

    page.once('dialog', (dialog) => {
      void dialog.dismiss();
    });

    await main.getByRole('button', { name: 'Elimina' }).click();

    await expect(main.getByRole('heading', { name: 'Mario Rossi', level: 1 })).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`/studio/condomini/${CONDOMINO_1_ID}`));
  });

  test('accepting confirm dialog deletes condomino and redirects to list', async ({ page }) => {
    await page.goto(`/studio/condomini/${CONDOMINO_1_ID}`);
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Mario Rossi', level: 1 })).toBeVisible();

    page.once('dialog', (dialog) => {
      void dialog.accept();
    });

    await main.getByRole('button', { name: 'Elimina' }).click();

    await expect(page).toHaveURL(/\/studio\/condomini$/, { timeout: 10_000 });
  });

  test.afterAll(() => {
    resetDatabase();
  });
});
