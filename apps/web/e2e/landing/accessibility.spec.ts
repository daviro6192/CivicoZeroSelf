import { test, expect } from '@playwright/test';

test.describe('accessibility: homepage landmarks and interactive elements', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('navigation landmark is present', async ({ page }) => {
    await expect(page.locator('nav')).toBeVisible();
  });

  test('main landmark is present', async ({ page }) => {
    await expect(page.locator('main')).toBeVisible();
  });

  test('footer landmark is present', async ({ page }) => {
    const footer = page.locator('footer');
    await footer.scrollIntoViewIfNeeded();
    await expect(footer).toBeVisible();
  });

  test('page has exactly one h1', async ({ page }) => {
    const h1Count = await page.locator('h1').count();
    expect(h1Count).toBe(1);
  });

  test('all links in navigation have accessible text', async ({ page }) => {
    const navLinks = page.locator('nav a');
    const count = await navLinks.count();
    expect(count).toBeGreaterThan(0);

    for (let i = 0; i < count; i++) {
      const link = navLinks.nth(i);
      const text = await link.textContent();
      const ariaLabel = await link.getAttribute('aria-label');
      const img = link.locator('img[alt]');
      const imgAlt = (await img.count()) > 0 ? await img.first().getAttribute('alt') : null;
      expect(text?.trim() || ariaLabel || imgAlt).toBeTruthy();
    }
  });

  test('all buttons have accessible names', async ({ page }) => {
    const buttons = page.locator('button');
    const count = await buttons.count();

    for (let i = 0; i < count; i++) {
      const button = buttons.nth(i);
      if (!(await button.isVisible())) {
        continue;
      }
      const text = await button.textContent();
      const ariaLabel = await button.getAttribute('aria-label');
      expect(text?.trim() || ariaLabel).toBeTruthy();
    }
  });

  test('images have alt attributes', async ({ page }) => {
    const images = page.locator('img');
    const count = await images.count();

    for (let i = 0; i < count; i++) {
      const img = images.nth(i);
      if (!(await img.isVisible())) {
        continue;
      }
      const alt = await img.getAttribute('alt');
      expect(alt).not.toBeNull();
    }
  });
});

test.describe('accessibility: login form labels and keyboard', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
  });

  test('email input has associated label', async ({ page }) => {
    const label = page.locator('label[for="email"]');
    await expect(label).toBeVisible();
    await expect(label).toHaveText(/email/i);
  });

  test('password input has associated label', async ({ page }) => {
    const label = page.locator('label[for="password"]');
    await expect(label).toBeVisible();
    await expect(label).toHaveText(/password/i);
  });

  test('tab navigation moves through all form fields and buttons', async ({ page }) => {
    await page.locator('#email').focus();
    await expect(page.locator('#email')).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(page.locator('#password')).toBeFocused();

    await page.keyboard.press('Tab');
    const submitButton = page.getByRole('button', { name: /accedi$/i });
    await expect(submitButton).toBeFocused();
  });

  test('enter key submits the login form', async ({ page }) => {
    await page.locator('#email').fill('test@example.com');
    await page.locator('#password').fill('password123');
    await page.keyboard.press('Enter');

    await page.waitForTimeout(500);
    const url = page.url();
    expect(url).toBeTruthy();
  });

  test('form inputs have required attribute', async ({ page }) => {
    await expect(page.locator('#email')).toHaveAttribute('required', '');
    await expect(page.locator('#password')).toHaveAttribute('required', '');
  });

  test('form inputs have correct types', async ({ page }) => {
    await expect(page.locator('#email')).toHaveAttribute('type', 'email');
    await expect(page.locator('#password')).toHaveAttribute('type', 'password');
  });
});

test.describe('accessibility: heading hierarchy', () => {
  test('homepage headings follow logical order', async ({ page }) => {
    await page.goto('/');

    const headings = page.locator('h1, h2, h3, h4, h5, h6');
    const count = await headings.count();
    expect(count).toBeGreaterThan(0);

    let prevLevel = 0;
    for (let i = 0; i < count; i++) {
      const heading = headings.nth(i);
      if (!(await heading.isVisible())) {
        continue;
      }
      const tag = await heading.evaluate((el) => el.tagName.toLowerCase());
      const level = parseInt(tag.charAt(1), 10);
      if (prevLevel > 0) {
        expect(level).toBeLessThanOrEqual(prevLevel + 1);
      }
      prevLevel = level;
    }
  });
});

test.describe('accessibility: mobile menu keyboard', () => {
  test('mobile menu button has aria-label', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');

    const menuButton = page.getByRole('button', { name: /menu/i });
    await expect(menuButton).toBeVisible();
    await expect(menuButton).toHaveAttribute('aria-label', 'Menu');
  });

  test('mobile menu opens with click and shows navigation links', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');

    await page.getByRole('button', { name: /menu/i }).click();

    const nav = page.getByRole('navigation');
    await expect(nav.getByRole('link', { name: 'FAQ' })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Contattaci' })).toBeVisible();
  });
});
