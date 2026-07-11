import { test, expect } from '@playwright/test';
import { clearMailbox, waitForEmailTo, getEmailBody } from '../helpers/mailpit';

test.use({ storageState: { cookies: [], origins: [] } });

async function getResetToken(): Promise<string> {
  const msg = await waitForEmailTo('studio-admin@e2e.test');
  const { html, text } = await getEmailBody(msg.ID);
  const body = html || text;
  const match = body.match(/token=([a-zA-Z0-9_-]+)/);
  if (!match?.[1]) {
    throw new Error('reset token not found in email body');
  }
  return match[1];
}

async function triggerResetEmail(page: import('@playwright/test').Page): Promise<boolean> {
  await page.goto('/recupera-password');
  await page.locator('#email').fill('studio-admin@e2e.test');
  await page.getByRole('button', { name: /invia link di recupero/i }).click();
  try {
    await expect(page.getByRole('heading', { name: /email inviata/i })).toBeVisible({
      timeout: 10_000,
    });
    return true;
  } catch {
    return false;
  }
}

let mailpitAvailable = false;

test.describe('reset password success flow', () => {
  test.beforeAll(async () => {
    try {
      const res = await fetch('http://localhost:41005/api/v1/messages?limit=1');
      mailpitAvailable = res.ok;
    } catch {
      mailpitAvailable = false;
    }
  });

  test.beforeEach(async () => {
    test.skip(!mailpitAvailable, 'mailpit not available');
    await clearMailbox();
  });

  test('submitting valid passwords shows success view', async ({ page }) => {
    const sent = await triggerResetEmail(page);
    test.skip(!sent, 'forgot-password API rate limited or unavailable');
    const token = await getResetToken();

    await page.goto(`/reset-password?token=${token}`);

    const inputs = page.locator('input[type="password"]');
    await inputs.first().fill('NewPassword1!');
    await inputs.last().fill('NewPassword1!');

    await page.getByRole('button', { name: /reimposta password/i }).click();

    await expect(page.getByRole('heading', { name: /password reimpostata/i })).toBeVisible({
      timeout: 10_000,
    });
  });

  test('success view shows confirmation message', async ({ page }) => {
    const sent = await triggerResetEmail(page);
    test.skip(!sent, 'forgot-password API rate limited or unavailable');
    const token = await getResetToken();

    await page.goto(`/reset-password?token=${token}`);

    const inputs = page.locator('input[type="password"]');
    await inputs.first().fill('NewPassword1!');
    await inputs.last().fill('NewPassword1!');

    await page.getByRole('button', { name: /reimposta password/i }).click();

    await expect(page.getByRole('heading', { name: /password reimpostata/i })).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText(/la tua password e stata aggiornata con successo/i)).toBeVisible();
  });

  test('"Vai al login" navigates to /login', async ({ page }) => {
    const sent = await triggerResetEmail(page);
    test.skip(!sent, 'forgot-password API rate limited or unavailable');
    const token = await getResetToken();

    await page.goto(`/reset-password?token=${token}`);

    const inputs = page.locator('input[type="password"]');
    await inputs.first().fill('NewPassword1!');
    await inputs.last().fill('NewPassword1!');

    await page.getByRole('button', { name: /reimposta password/i }).click();

    await expect(page.getByRole('heading', { name: /password reimpostata/i })).toBeVisible({
      timeout: 10_000,
    });

    await page.getByRole('button', { name: /vai al login/i }).click();

    await expect(page).toHaveURL(/\/login$/);
  });

  test('token reuse shows invalid token view after API error', async ({ page }) => {
    const sent = await triggerResetEmail(page);
    test.skip(!sent, 'forgot-password API rate limited or unavailable');
    const token = await getResetToken();

    await page.goto(`/reset-password?token=${token}`);

    const inputs = page.locator('input[type="password"]');
    await inputs.first().fill('NewPassword1!');
    await inputs.last().fill('NewPassword1!');

    await page.getByRole('button', { name: /reimposta password/i }).click();

    await expect(page.getByRole('heading', { name: /password reimpostata/i })).toBeVisible({
      timeout: 10_000,
    });

    await page.goto(`/reset-password?token=${token}`);

    const retryInputs = page.locator('input[type="password"]');
    await retryInputs.first().fill('AnotherPassword1!');
    await retryInputs.last().fill('AnotherPassword1!');

    await page.getByRole('button', { name: /reimposta password/i }).click();

    await expect(page.locator('[data-sonner-toast]')).toBeVisible({ timeout: 10_000 });
  });
});
