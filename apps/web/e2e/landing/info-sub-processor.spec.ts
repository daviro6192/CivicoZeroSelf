import { test, expect } from '@playwright/test';

test.describe('sub-processor page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/sub-processor');
  });

  test('page loads with status 200', async ({ page }) => {
    const response = await page.goto('/sub-processor');

    expect(response?.status()).toBe(200);
  });

  test('displays page heading', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1, name: /sub-processor/i })).toBeVisible();
  });

  test('displays subtitle', async ({ page }) => {
    await expect(page.getByText(/fornitori terzi che trattano dati/i)).toBeVisible();
  });

  test('displays GDPR notice', async ({ page }) => {
    await expect(page.getByText(/art\. 28 del gdpr/i)).toBeVisible();
  });

  test.describe('processor cards', () => {
    test('displays Vercel card', async ({ page }) => {
      await expect(page.getByRole('heading', { name: 'Vercel' })).toBeVisible();
      await expect(page.getByText('Hosting e CDN')).toBeVisible();
    });

    test('displays Neon card', async ({ page }) => {
      await expect(page.getByRole('heading', { name: 'Neon' })).toBeVisible();
      await expect(page.getByText('Database PostgreSQL')).toBeVisible();
    });

    test('displays Resend card', async ({ page }) => {
      await expect(page.getByRole('heading', { name: 'Resend' })).toBeVisible();
      await expect(page.getByText('Email Transazionale')).toBeVisible();
    });

    test('displays OpenAI card', async ({ page }) => {
      await expect(page.getByRole('heading', { name: 'OpenAI' })).toBeVisible();
      await expect(page.getByText('Elaborazione AI')).toBeVisible();
    });

    test('displays Stripe card', async ({ page }) => {
      await expect(page.getByRole('heading', { name: 'Stripe' })).toBeVisible();
      await expect(page.getByText('Pagamenti')).toBeVisible();
    });

    test('displays location info for each processor', async ({ page }) => {
      await expect(page.getByText('USA (EU data region)')).toBeVisible();
      await expect(page.getByText('EU (Francoforte)')).toBeVisible();
    });

    test('displays data processed info', async ({ page }) => {
      await expect(page.getByText(/tutti i dati applicativi/i)).toBeVisible();
      await expect(page.getByText(/indirizzi email/i)).toBeVisible();
    });
  });

  test('displays last update date', async ({ page }) => {
    await expect(page.getByText(/ultimo aggiornamento/i)).toBeVisible();
  });
});
