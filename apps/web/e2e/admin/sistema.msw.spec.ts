import { test, expect } from '@playwright/test';

test.use({ storageState: 'e2e/.auth/msw-super-admin.json' });

test.describe('admin sistema (msw)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/admin/sistema');
  });

  test('page loads without errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    const response = await page.goto('/admin/sistema');

    expect(response?.status()).toBeLessThan(400);
    expect(errors).toHaveLength(0);
  });

  test('stat cards are visible', async ({ page }) => {
    await expect(page.getByText('Uptime')).toBeVisible();
    await expect(page.getByText('CPU').first()).toBeVisible();
    await expect(page.getByText('RAM').first()).toBeVisible();
    await expect(page.getByText('Disco').first()).toBeVisible();
  });

  test('stat card values are visible', async ({ page }) => {
    await expect(page.getByText('47g 13h')).toBeVisible();
    await expect(page.getByText('34%')).toBeVisible();
    await expect(page.getByText('6.2 / 16 GB')).toBeVisible();
    await expect(page.getByText('124 / 500 GB')).toBeVisible();
  });

  test('system metrics card is visible', async ({ page }) => {
    await expect(page.getByText('Metriche di Sistema')).toBeVisible();
  });

  test('system metrics progress bars are visible', async ({ page }) => {
    const progressBars = page.getByRole('progressbar');
    await expect(progressBars).toHaveCount(3);
  });

  test('system metrics show percentage values', async ({ page }) => {
    await expect(page.getByText('34 / 100 % (34%)')).toBeVisible();
    await expect(page.getByText('6.2 / 16 GB (39%)')).toBeVisible();
    await expect(page.getByText('124 / 500 GB (25%)')).toBeVisible();
  });

  test('services status card is visible', async ({ page }) => {
    await expect(page.getByText('Stato Servizi')).toBeVisible();
  });

  test('all services are listed', async ({ page }) => {
    await expect(page.getByText('PostgreSQL')).toBeVisible();
    await expect(page.getByText('Redis')).toBeVisible();
    await expect(page.getByText('Garage (S3)')).toBeVisible();
    await expect(page.getByText('Email Service')).toBeVisible();
    await expect(page.getByText('Worker AI')).toBeVisible();
  });

  test('service latency values are shown', async ({ page }) => {
    await expect(page.getByText('Latenza: 2ms')).toBeVisible();
    await expect(page.getByText('Latenza: 0.5ms')).toBeVisible();
    await expect(page.getByText('Latenza: 8ms')).toBeVisible();
    await expect(page.getByText('Latenza: 120ms')).toBeVisible();
    await expect(page.getByText('Latenza: 450ms')).toBeVisible();
  });

  test('service status badges render correctly', async ({ page }) => {
    const onlineBadges = page.getByText('Online', { exact: true });
    expect(await onlineBadges.count()).toBe(4);
    await expect(onlineBadges.first()).toHaveClass(/bg-emerald-50/);

    const degradedBadge = page.getByText('Degradato');
    await expect(degradedBadge).toBeVisible();
    await expect(degradedBadge).toHaveClass(/bg-amber-50/);
  });
});
