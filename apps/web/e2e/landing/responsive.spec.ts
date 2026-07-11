import { test, expect } from '@playwright/test';
import path from 'node:path';

const MOBILE = { width: 375, height: 667 };
const TABLET = { width: 768, height: 1024 };
const DESKTOP = { width: 1280, height: 800 };

test.describe('responsive - mobile (375x667)', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(MOBILE);
  });

  test('homepage shows hamburger menu and hides desktop nav', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('button', { name: /menu/i })).toBeVisible();
    await expect(page.locator('.hidden.md\\:flex').first()).not.toBeVisible();
  });

  test('homepage heading is visible and fits viewport', async ({ page }) => {
    await page.goto('/');

    const heading = page.getByRole('heading', { level: 1, name: /gestione condominiale/i });
    await expect(heading).toBeVisible();

    const box = await heading.boundingBox();
    expect(box).toBeTruthy();
    if (box) {
      expect(box.width).toBeLessThanOrEqual(MOBILE.width);
    }
  });

  test('login form fits mobile viewport', async ({ page }) => {
    await page.goto('/login');

    const emailInput = page.locator('#email');
    const passwordInput = page.locator('#password');
    const submitBtn = page.getByRole('button', { name: /accedi$/i });

    await expect(emailInput).toBeVisible();
    await expect(passwordInput).toBeVisible();
    await expect(submitBtn).toBeVisible();

    const emailBox = await emailInput.boundingBox();
    expect(emailBox).toBeTruthy();
    if (emailBox) {
      expect(emailBox.x).toBeGreaterThanOrEqual(0);
      expect(emailBox.x + emailBox.width).toBeLessThanOrEqual(MOBILE.width);
    }
  });

  test('hamburger menu opens and shows navigation links', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('button', { name: /menu/i }).click();

    const nav = page.getByRole('navigation');
    await expect(nav.getByRole('link', { name: 'FAQ' })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Contattaci' })).toBeVisible();
  });
});

test.describe('responsive - tablet (768x1024)', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(TABLET);
  });

  test('homepage shows desktop nav links', async ({ page }) => {
    await page.goto('/');

    const nav = page.getByRole('navigation');
    await expect(nav.getByRole('link', { name: 'FAQ' })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Contattaci' })).toBeVisible();
  });

  test('homepage hero heading is visible', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1, name: /gestione condominiale/i })).toBeVisible();
  });

  test('login form renders correctly at tablet width', async ({ page }) => {
    await page.goto('/login');

    await expect(page.locator('#email')).toBeVisible();
    await expect(page.locator('#password')).toBeVisible();
    await expect(page.getByRole('button', { name: /accedi$/i })).toBeVisible();
  });

  test('footer is visible with legal links', async ({ page }) => {
    await page.goto('/');

    const footer = page.locator('footer');
    await footer.scrollIntoViewIfNeeded();

    await expect(footer.getByRole('link', { name: /privacy policy/i })).toBeVisible();
  });
});

test.describe('responsive - desktop (1280x800)', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(DESKTOP);
  });

  test('homepage shows full navigation bar with CTA buttons', async ({ page }) => {
    await page.goto('/');

    const nav = page.getByRole('navigation');
    await expect(nav.getByRole('link', { name: 'FAQ' })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Contattaci' })).toBeVisible();

    await expect(page.getByRole('link', { name: /accedi/i }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /inizia gratis/i }).first()).toBeVisible();
  });

  test('homepage hamburger menu is hidden', async ({ page }) => {
    await page.goto('/');

    const hamburger = page.getByRole('button', { name: /menu/i });
    await expect(hamburger).not.toBeVisible();
  });

  test('login form is centered and not stretched', async ({ page }) => {
    await page.goto('/login');

    const emailInput = page.locator('#email');
    await expect(emailInput).toBeVisible();

    const box = await emailInput.boundingBox();
    expect(box).toBeTruthy();
    if (box) {
      expect(box.width).toBeLessThan(DESKTOP.width * 0.8);
    }
  });

  test('homepage hero CTA links are visible', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('link', { name: /inizia gratis/i }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /richiedi una demo/i }).first()).toBeVisible();
  });
});

test.describe('responsive - dashboard (authenticated)', () => {
  test.use({
    storageState: path.join(__dirname, '../.auth/studio-admin.json'),
  });

  test('mobile: sidebar is hidden, hamburger opens sheet', async ({ page }) => {
    await page.setViewportSize(MOBILE);
    await page.goto('/studio/dashboard');

    const desktopSidebar = page.locator('.hidden.md\\:block').first();
    await expect(desktopSidebar).not.toBeVisible();

    const hamburger = page.locator('button:has(svg.lucide-menu)').first();
    await expect(hamburger).toBeVisible();
  });

  test('desktop: sidebar is visible alongside content', async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto('/studio/dashboard');

    const sidebarLink = page.locator('a[href="/studio/dashboard"]');
    await expect(sidebarLink.first()).toBeVisible();

    await expect(page.getByRole('link', { name: 'Immobili' })).toBeVisible();
  });

  test('tablet: sidebar is visible at md breakpoint', async ({ page }) => {
    await page.setViewportSize(TABLET);
    await page.goto('/studio/dashboard');

    const sidebarLink = page.locator('a[href="/studio/dashboard"]');
    await expect(sidebarLink.first()).toBeVisible();
  });
});
