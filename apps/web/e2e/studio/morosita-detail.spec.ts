import { test, expect } from '@playwright/test';

test.describe('morosita detail page', () => {
  test.skip('page loads with condomino name as heading', () => {
    // requires specific seed data
  });

  test.skip('breadcrumb shows Morosita link', () => {
    // requires specific seed data
  });

  test.skip('info card is visible', () => {
    // requires specific seed data
  });

  test.skip('info card shows condomino name', () => {
    // requires specific seed data
  });

  test.skip('info card shows building name', () => {
    // requires specific seed data
  });

  test.skip('info card shows amount owed', () => {
    // requires specific seed data
  });

  test.skip('info card shows months overdue', () => {
    // requires specific seed data
  });

  test.skip('info card shows last payment date', () => {
    // requires specific seed data
  });

  test.skip('info card shows status badge', () => {
    // requires specific seed data
  });

  test.skip('notification history card is visible', () => {
    // requires specific seed data
  });

  test.skip('notification history shows solicitation entries', () => {
    // requires specific seed data
  });

  test.skip('invia sollecito button is visible', () => {
    // requires specific seed data
  });
});

test.describe('morosita detail page - critical case', () => {
  test.skip('page loads with condomino name as heading', () => {
    // requires specific seed data
  });

  test.skip('info card shows critical status', () => {
    // requires specific seed data
  });

  test.skip('info card shows higher amount owed', () => {
    // requires specific seed data
  });

  test.skip('info card shows 6 months overdue', () => {
    // requires specific seed data
  });

  test.skip('notification history shows 4 solicitations', () => {
    // requires specific seed data
  });
});

test.describe('morosita detail page - not found', () => {
  test('shows not found state for invalid id', async ({ page }) => {
    await page.goto('/studio/morosita/invalid-id');
    const main = page.getByRole('main');
    await expect(main.getByText('Morosita non trovata')).toBeVisible();
  });

  test('shows back to list button on not found', async ({ page }) => {
    await page.goto('/studio/morosita/invalid-id');
    const main = page.getByRole('main');
    await expect(main.getByRole('button', { name: 'Torna alla lista' })).toBeVisible();
  });
});
