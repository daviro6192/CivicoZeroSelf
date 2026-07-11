import { test, expect } from '@playwright/test';

const ASSEMBLY_1_ID = '00000000-0000-0000-0000-000000000901';

test.describe('assemblee detail page (bozza)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`/studio/assemblee/${ASSEMBLY_1_ID}`);
    await expect(page.getByRole('heading', { name: 'Assemblea ordinaria 2026', level: 1 })).toBeVisible();
  });

  test('page loads with assembly title as heading', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Assemblea ordinaria 2026', level: 1 })).toBeVisible();
  });

  test('breadcrumb shows assemblee link', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('link', { name: 'Assemblee' })).toBeVisible();
  });

  test('status badge shows bozza', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Bozza')).toBeVisible();
  });

  test('shows ordinaria type badge', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Ordinaria').first()).toBeVisible();
  });

  test('shows building name', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Condominio Roma 1')).toBeVisible();
  });

  test('dettagli card is visible with editable fields', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Dettagli')).toBeVisible();
    await expect(main.getByText('Titolo')).toBeVisible();
    await expect(main.getByText('Data').first()).toBeVisible();
    await expect(main.getByText('Ora')).toBeVisible();
    await expect(main.getByText('Luogo')).toBeVisible();
  });

  test('titolo field has seed value', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.locator('input[value="Assemblea ordinaria 2026"]')).toBeVisible();
  });

  test('ora field has seed value', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.locator('input[value="18:00"]')).toBeVisible();
  });

  test('luogo field has seed value', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.locator('input[value="Sala riunioni Via Roma 1"]')).toBeVisible();
  });

  test('salva modifiche button is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Salva modifiche' })).toBeVisible();
  });

  test('partecipanti section is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Partecipanti').first()).toBeVisible();
  });

  test('ordine del giorno section is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Ordine del Giorno')).toBeVisible();
  });

  test('convoca assemblea button is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Convoca Assemblea' })).toBeVisible();
  });

  test('anteprima convocazione link is visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('link', { name: 'Anteprima convocazione' })).toBeVisible();
  });

  test('anteprima convocazione links to correct page', async ({ page }) => {
    const main = page.getByRole('main');
    const link = main.getByRole('link', { name: 'Anteprima convocazione' });
    await expect(link).toHaveAttribute('href', `/studio/assemblee/${ASSEMBLY_1_ID}/convocazione`);
  });
});
