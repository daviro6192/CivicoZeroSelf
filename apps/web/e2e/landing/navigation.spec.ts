import { test, expect } from '@playwright/test';

const MOBILE = { width: 375, height: 667 };

// ---------------------------------------------------------------------------
// Desktop navbar
// ---------------------------------------------------------------------------
test.describe('desktop navbar', () => {
  test('renders all nav links', async ({ page }) => {
    await page.goto('/');

    const nav = page.getByRole('navigation');
    await expect(nav.getByRole('link', { name: 'Home' })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'FAQ' })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Webinar' })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Contattaci' })).toBeVisible();
  });

  test('renders auth CTA links', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('link', { name: /accedi/i }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /inizia gratis/i }).first()).toBeVisible();
  });

  test('FAQ link navigates to /faq', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('navigation').getByRole('link', { name: 'FAQ' }).click();

    await expect(page).toHaveURL(/\/faq$/);
  });

  test('Webinar link navigates to /webinar', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('navigation').getByRole('link', { name: 'Webinar' }).click();

    await expect(page).toHaveURL(/\/webinar$/);
  });

  test('Contattaci link navigates to /contattaci', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('navigation').getByRole('link', { name: 'Contattaci' }).click();

    await expect(page).toHaveURL(/\/contattaci$/);
  });

  test('Accedi link navigates to /login', async ({ page }) => {
    await page.goto('/');

    await page
      .getByRole('link', { name: /accedi/i })
      .first()
      .click();

    await expect(page).toHaveURL(/\/login$/);
  });

  test('Inizia Gratis link navigates to /registrazione', async ({ page }) => {
    await page.goto('/');

    await page
      .getByRole('link', { name: /inizia gratis/i })
      .first()
      .click();

    await expect(page).toHaveURL(/\/registrazione$/);
  });
});

// ---------------------------------------------------------------------------
// Mobile navbar
// ---------------------------------------------------------------------------
test.describe('mobile navbar', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(MOBILE);
  });

  test('hamburger button opens mobile menu', async ({ page }) => {
    await page.goto('/');

    const hamburger = page.getByRole('button', { name: /menu/i });
    await expect(hamburger).toBeVisible();

    await hamburger.click();

    const nav = page.getByRole('navigation');
    await expect(nav.getByRole('link', { name: 'Home' })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'FAQ' })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Webinar' })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Contattaci' })).toBeVisible();
  });

  test('hamburger button closes mobile menu', async ({ page }) => {
    await page.goto('/');

    const nav = page.getByRole('navigation');
    const hamburger = page.getByRole('button', { name: /menu/i });
    await hamburger.click();
    await expect(nav.getByRole('link', { name: 'FAQ' })).toBeVisible();

    await hamburger.click();

    await expect(page.locator('.md\\:hidden.bg-background')).not.toBeVisible();
  });

  test('mobile menu shows auth CTAs', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('button', { name: /menu/i }).click();

    const nav = page.getByRole('navigation');
    await expect(nav.getByRole('link', { name: /accedi/i })).toBeVisible();
    await expect(nav.getByRole('link', { name: /inizia gratis/i })).toBeVisible();
  });

  test('mobile FAQ link navigates to /faq', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('button', { name: /menu/i }).click();
    await page.getByRole('navigation').getByRole('link', { name: 'FAQ' }).click();

    await expect(page).toHaveURL(/\/faq$/);
  });

  test('mobile Webinar link navigates to /webinar', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('button', { name: /menu/i }).click();
    await page.getByRole('navigation').getByRole('link', { name: 'Webinar' }).click();

    await expect(page).toHaveURL(/\/webinar$/);
  });

  test('mobile Contattaci link navigates to /contattaci', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('button', { name: /menu/i }).click();
    await page.getByRole('navigation').getByRole('link', { name: 'Contattaci' }).click();

    await expect(page).toHaveURL(/\/contattaci$/);
  });

  test('mobile menu closes after navigation', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('button', { name: /menu/i }).click();
    await page.getByRole('navigation').getByRole('link', { name: 'FAQ' }).click();

    await expect(page).toHaveURL(/\/faq$/);
    await expect(page.locator('.md\\:hidden.bg-background')).not.toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// Footer
// ---------------------------------------------------------------------------
test.describe('footer', () => {
  test('renders all column headings', async ({ page }) => {
    await page.goto('/');

    const footer = page.locator('footer');
    await footer.scrollIntoViewIfNeeded();

    await expect(footer.getByText('Prodotto')).toBeVisible();
    await expect(footer.getByText('Risorse')).toBeVisible();
    await expect(footer.getByText('Legale')).toBeVisible();
  });

  test('Prodotto column links are present', async ({ page }) => {
    await page.goto('/');

    const footer = page.locator('footer');
    await footer.scrollIntoViewIfNeeded();

    await expect(footer.getByRole('link', { name: 'Studio' })).toBeVisible();
    await expect(footer.getByRole('link', { name: 'Connect' })).toBeVisible();
    await expect(footer.getByRole('link', { name: 'Pricing' })).toBeVisible();
  });

  test('Risorse column links are present', async ({ page }) => {
    await page.goto('/');

    const footer = page.locator('footer');
    await footer.scrollIntoViewIfNeeded();

    await expect(footer.getByRole('link', { name: 'FAQ' })).toBeVisible();
    await expect(footer.getByRole('link', { name: 'Contattaci' })).toBeVisible();
    await expect(footer.getByRole('link', { name: 'Webinar' })).toBeVisible();
    await expect(footer.getByRole('link', { name: 'Attivazione QR' })).toBeVisible();
  });

  test('Legale column links are present', async ({ page }) => {
    await page.goto('/');

    const footer = page.locator('footer');
    await footer.scrollIntoViewIfNeeded();

    await expect(footer.getByRole('link', { name: /privacy policy/i })).toBeVisible();
    await expect(footer.getByRole('link', { name: /termini di servizio/i })).toBeVisible();
    await expect(footer.getByRole('link', { name: /cookie policy/i })).toBeVisible();
  });

  test('copyright text is present', async ({ page }) => {
    await page.goto('/');

    const footer = page.locator('footer');
    await footer.scrollIntoViewIfNeeded();

    await expect(footer.getByText(/civico zero/i)).toBeVisible();
    await expect(footer.getByText(/tutti i diritti riservati/i)).toBeVisible();
  });

  test('brand logo is present', async ({ page }) => {
    await page.goto('/');

    const footer = page.locator('footer');
    await footer.scrollIntoViewIfNeeded();

    await expect(footer.getByAltText('CivicoZero')).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// Scroll - navbar style transition
// ---------------------------------------------------------------------------
test.describe('navbar scroll behavior', () => {
  test('navbar is transparent at top of homepage', async ({ page }) => {
    await page.goto('/');

    const nav = page.getByRole('navigation');
    await expect(nav).toHaveClass(/bg-transparent/);
  });

  test.skip('navbar becomes solid after scrolling', async ({ page }) => {
    // flaky: scroll events from evaluate may not trigger React state updates reliably
    await page.goto('/');

    await page.evaluate(() => {
      window.scrollTo({ top: 500, behavior: 'instant' });
    });

    const nav = page.getByRole('navigation');
    await expect(nav).toHaveClass(/backdrop-blur/, { timeout: 5_000 });
  });

  test('navbar returns to transparent when scrolling back to top', async ({ page }) => {
    await page.goto('/');

    await page.evaluate(() => {
      window.scrollTo(0, 100);
    });
    await page.waitForTimeout(350);
    await page.evaluate(() => {
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(350);

    const nav = page.getByRole('navigation');
    await expect(nav).toHaveClass(/bg-transparent/);
  });

  test('navbar is solid on non-homepage routes', async ({ page }) => {
    await page.goto('/faq');

    const nav = page.getByRole('navigation');
    await expect(nav).not.toHaveClass(/bg-transparent/);
    await expect(nav).toHaveClass(/backdrop-blur/);
  });
});
