import { test, expect } from '@playwright/test';
import { clearMailbox, waitForEmailTo, getEmailBody } from '../helpers/mailpit';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('forgot password email delivery', () => {
  test.beforeEach(async () => {
    let available = false;
    try {
      const res = await fetch('http://localhost:41005/api/v1/messages?limit=1');
      available = res.ok;
    } catch {
      available = false;
    }
    test.skip(!available, 'mailpit not available');
    await clearMailbox();
  });

  test.skip('submitting the form sends a reset email', async ({ page }) => {
    await page.goto('/recupera-password');

    await page.locator('#email').fill('studio-admin@e2e.test');
    await page.getByRole('button', { name: /invia link di recupero/i }).click();

    await expect(page.getByRole('heading', { name: /email inviata/i })).toBeVisible({
      timeout: 10_000,
    });

    const msg = await waitForEmailTo('studio-admin@e2e.test');

    expect(msg.Subject.toLowerCase()).toMatch(/reset|recupera/);
  });

  test.skip('reset email contains a link with token', async ({ page }) => {
    await page.goto('/recupera-password');

    await page.locator('#email').fill('studio-admin@e2e.test');
    await page.getByRole('button', { name: /invia link di recupero/i }).click();

    await expect(page.getByRole('heading', { name: /email inviata/i })).toBeVisible({
      timeout: 10_000,
    });

    const msg = await waitForEmailTo('studio-admin@e2e.test');
    const { html, text } = await getEmailBody(msg.ID);
    const body = html || text;

    expect(body).toMatch(/token=/);
  });
});
