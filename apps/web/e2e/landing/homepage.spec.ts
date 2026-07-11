import { test, expect } from '@playwright/test';

test.describe('landing homepage (real)', () => {
  test('loads homepage without errors', async ({ page }) => {
    const response = await page.goto('/');

    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: /gestione condominiale/i })).toBeVisible();
  });

  test('hero CTA navigates to registration', async ({ page }) => {
    await page.goto('/');

    await page
      .getByRole('link', { name: /inizia gratis/i })
      .first()
      .click();

    await expect(page).toHaveURL(/\/registrazione$/);
    await expect(page.getByRole('heading', { name: /crea il tuo account/i })).toBeVisible();
  });

  test('navbar FAQ link navigates to /faq', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('navigation').getByRole('link', { name: 'FAQ' }).click();

    await expect(page).toHaveURL(/\/faq$/);
    await expect(page.getByRole('heading', { level: 1, name: /domande frequenti/i })).toBeVisible();
  });

  test('footer privacy link is present', async ({ page }) => {
    await page.goto('/');

    const footer = page.locator('footer');
    await footer.scrollIntoViewIfNeeded();

    await expect(footer.getByRole('link', { name: /privacy policy/i })).toBeVisible();
  });

  test('footer terms link is present', async ({ page }) => {
    await page.goto('/');

    const footer = page.locator('footer');
    await footer.scrollIntoViewIfNeeded();

    await expect(footer.getByRole('link', { name: /termini di servizio/i })).toBeVisible();
  });

  test('mobile menu opens and navigates', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');

    await page.getByRole('button', { name: /menu/i }).click();
    await page.getByRole('navigation').getByRole('link', { name: 'FAQ' }).click();

    await expect(page).toHaveURL(/\/faq$/);
    await expect(page.getByRole('heading', { level: 1, name: /domande frequenti/i })).toBeVisible();
  });
});
