import { test, expect } from '@playwright/test';

test.describe('connect comunicazioni detail page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/connect/comunicazioni');
  });

  test('clicking a communication shows detail view', async ({ page }) => {
    await page.getByText('Avviso lavori manutenzione ascensore').click();

    await expect(page.getByRole('heading', { name: 'Avviso lavori manutenzione ascensore' })).toBeVisible();
  });

  test('detail view shows back button', async ({ page }) => {
    await page.getByText('Avviso lavori manutenzione ascensore').click();

    await expect(page.getByText('Torna alle comunicazioni')).toBeVisible();
  });

  test('detail view shows communication body', async ({ page }) => {
    await page.getByText('Avviso lavori manutenzione ascensore').click();

    await expect(page.getByText(/lavori di manutenzione ordinaria/)).toBeVisible();
  });

  test('detail view shows formatted date', async ({ page }) => {
    await page.getByText('Avviso lavori manutenzione ascensore').click();

    await expect(page.getByText(/25 marzo 2026/)).toBeVisible();
  });

  test('detail view shows attachments section for communication with attachments', async ({ page }) => {
    await page.getByText('Avviso lavori manutenzione ascensore').click();

    await expect(page.getByText(/Allegati/)).toBeVisible();
  });

  test('back button returns to communication list', async ({ page }) => {
    await page.getByText('Avviso lavori manutenzione ascensore').click();
    await page.getByText('Torna alle comunicazioni').click();

    await expect(page.getByRole('heading', { name: 'Comunicazioni' })).toBeVisible();
  });

  test('assembly communication detail shows full body', async ({ page }) => {
    await page.getByText('Convocazione Assemblea Ordinaria 15/01/2026').click();

    await expect(page.getByText(/assemblea ordinaria annuale/)).toBeVisible();
  });

  test('assembly communication detail shows attachments count', async ({ page }) => {
    await page.getByText('Convocazione Assemblea Ordinaria 15/01/2026').click();

    await expect(page.getByText('Allegati (2)')).toBeVisible();
  });
});
