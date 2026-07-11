import { test, expect } from '@playwright/test';

test.describe('incentivi page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/incentivi');
  });

  test('page loads with status 200', async ({ page }) => {
    const response = await page.goto('/incentivi');

    expect(response?.status()).toBe(200);
  });

  test('displays page heading', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1, name: /incentivi fiscali/i })).toBeVisible();
  });

  test('displays agevolazioni badge', async ({ page }) => {
    await expect(page.getByText(/agevolazioni 2025-2026/i)).toBeVisible();
  });

  test('displays hero highlights', async ({ page }) => {
    await expect(page.getByText(/detrazioni fino all'85%/i)).toBeVisible();
    await expect(page.getByText(/valorizzazione immobili/i)).toBeVisible();
    await expect(page.getByText(/gestione documentale/i)).toBeVisible();
  });

  test.describe('incentivi grid', () => {
    test('displays grid section heading', async ({ page }) => {
      await expect(page.getByRole('heading', { name: /incentivi disponibili/i })).toBeVisible();
    });

    test('displays Superbonus card', async ({ page }) => {
      await expect(page.getByRole('heading', { name: 'Superbonus' })).toBeVisible();
      await expect(page.getByText(/detrazione: 70%/i)).toBeVisible();
    });

    test('displays Ecobonus card', async ({ page }) => {
      await expect(page.getByRole('heading', { name: 'Ecobonus' })).toBeVisible();
      await expect(page.getByText(/50% - 65%/i)).toBeVisible();
    });

    test('displays Bonus Facciate card', async ({ page }) => {
      await expect(page.getByRole('heading', { name: 'Bonus Facciate' })).toBeVisible();
      await expect(page.getByText(/detrazione: 60%/i)).toBeVisible();
    });

    test('displays Sismabonus card', async ({ page }) => {
      await expect(page.getByRole('heading', { name: 'Sismabonus' })).toBeVisible();
      await expect(page.getByText(/50% - 85%/i)).toBeVisible();
    });

    test('displays status badges', async ({ page }) => {
      const activeBadges = page.getByText('Attivo');
      const expiringBadges = page.getByText('In scadenza');

      await expect(activeBadges.first()).toBeVisible();
      await expect(expiringBadges.first()).toBeVisible();
    });

    test('displays requirements lists', async ({ page }) => {
      await expect(page.getByText(/requisiti principali/i).first()).toBeVisible();
      await expect(page.getByText(/miglioramento di almeno 2 classi/i)).toBeVisible();
    });
  });

  test.describe('assistance CTA', () => {
    test('displays assistance heading', async ({ page }) => {
      await expect(page.getByRole('heading', { name: /bisogno di assistenza/i })).toBeVisible();
    });

    test('displays consultation link', async ({ page }) => {
      const link = page.getByRole('link', { name: /richiedi consulenza/i });

      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute('href', '/contattaci');
    });

    test('displays FAQ link', async ({ page }) => {
      const link = page.getByRole('link', { name: /domande frequenti/i });

      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute('href', '/faq');
    });
  });
});
