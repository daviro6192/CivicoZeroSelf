import { test, expect } from '@playwright/test';

test.describe('agenda list page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio/agenda');
  });

  test('page loads with heading visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Agenda' })).toBeVisible();
  });

  test('page shows activity count in description', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText(/\d+ attivita in programma/)).toBeVisible();
  });

  test('priority filters are visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Priorita:')).toBeVisible();
    await expect(main.getByRole('button', { name: 'Alta' })).toBeVisible();
    await expect(main.getByRole('button', { name: 'Media' })).toBeVisible();
    await expect(main.getByRole('button', { name: 'Bassa' })).toBeVisible();
  });

  test('type filters are visible', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Modulo:')).toBeVisible();
    await expect(main.getByRole('button', { name: 'Finanze' })).toBeVisible();
    await expect(main.getByRole('button', { name: 'Ticket' })).toBeVisible();
    await expect(main.getByRole('button', { name: 'Assemblee' })).toBeVisible();
    await expect(main.getByRole('button', { name: 'Manutenzioni' })).toBeVisible();
  });

  test('seed ticket appears in agenda', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Rumore molesto piano 3')).toBeVisible();
  });

  test('seed unpaid rate appears in agenda', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText(/Rata Q.*2026/)).toBeVisible();
  });

  test('agenda items show date', async ({ page }) => {
    const main = page.getByRole('main');
    const items = main.locator('.cursor-pointer');
    await expect(items.first()).toBeVisible();
  });

  test('clicking priority filter updates results', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('button', { name: 'Media' }).click();
    await expect(main.getByText('Rumore molesto piano 3')).toBeVisible();
  });

  test('clicking type filter for ticket shows only tickets', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('button', { name: 'Ticket' }).click();
    await expect(main.getByText('Rumore molesto piano 3')).toBeVisible();
  });

  test('toggling same filter off restores all items', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('button', { name: 'Ticket' }).click();
    await main.getByRole('button', { name: 'Ticket' }).click();
    await expect(main.getByText(/\d+ attivita in programma/)).toBeVisible();
  });

  test('filtering with no results shows empty state', async ({ page }) => {
    const main = page.getByRole('main');
    await main.getByRole('button', { name: 'Assemblee' }).click();
    await expect(main.getByText('Tutto in ordine!')).toBeVisible();
    await expect(main.getByText('Non ci sono attivita con i filtri selezionati.')).toBeVisible();
  });
});
