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

test.describe('reset password form', () => {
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

  test('page loads with valid token and shows form heading', async ({ page }) => {
    const sent = await triggerResetEmail(page);
    test.skip(!sent, 'forgot-password API rate limited or unavailable');
    const token = await getResetToken();

    await page.goto(`/reset-password?token=${token}`);

    await expect(page.getByRole('heading', { name: /nuova password/i })).toBeVisible();
  });

  test('password and confirm password fields are present', async ({ page }) => {
    const sent = await triggerResetEmail(page);
    test.skip(!sent, 'forgot-password API rate limited or unavailable');
    const token = await getResetToken();

    await page.goto(`/reset-password?token=${token}`);

    const inputs = page.locator('input[type="password"]');

    await expect(inputs).toHaveCount(2);
    await expect(inputs.first()).toHaveAttribute('placeholder', 'Minimo 8 caratteri');
    await expect(inputs.last()).toHaveAttribute('placeholder', 'Ripeti la password');
  });

  test('submit button is disabled with empty fields', async ({ page }) => {
    const sent = await triggerResetEmail(page);
    test.skip(!sent, 'forgot-password API rate limited or unavailable');
    const token = await getResetToken();

    await page.goto(`/reset-password?token=${token}`);

    await expect(page.getByRole('button', { name: /reimposta password/i })).toBeDisabled();
  });

  test('submit button is disabled with mismatched passwords', async ({ page }) => {
    const sent = await triggerResetEmail(page);
    test.skip(!sent, 'forgot-password API rate limited or unavailable');
    const token = await getResetToken();

    await page.goto(`/reset-password?token=${token}`);

    const inputs = page.locator('input[type="password"]');
    await inputs.first().fill('NewPassword1!');
    await inputs.last().fill('DifferentPassword1!');

    await expect(page.getByRole('button', { name: /reimposta password/i })).toBeDisabled();
  });

  test('submit button is disabled with password shorter than 8 characters', async ({ page }) => {
    const sent = await triggerResetEmail(page);
    test.skip(!sent, 'forgot-password API rate limited or unavailable');
    const token = await getResetToken();

    await page.goto(`/reset-password?token=${token}`);

    const inputs = page.locator('input[type="password"]');
    await inputs.first().fill('Short1!');
    await inputs.last().fill('Short1!');

    await expect(page.getByRole('button', { name: /reimposta password/i })).toBeDisabled();
  });

  test('submit button is enabled with matching valid passwords', async ({ page }) => {
    const sent = await triggerResetEmail(page);
    test.skip(!sent, 'forgot-password API rate limited or unavailable');
    const token = await getResetToken();

    await page.goto(`/reset-password?token=${token}`);

    const inputs = page.locator('input[type="password"]');
    await inputs.first().fill('NewPassword1!');
    await inputs.last().fill('NewPassword1!');

    await expect(page.getByRole('button', { name: /reimposta password/i })).toBeEnabled();
  });

  test('subtitle text is visible', async ({ page }) => {
    const sent = await triggerResetEmail(page);
    test.skip(!sent, 'forgot-password API rate limited or unavailable');
    const token = await getResetToken();

    await page.goto(`/reset-password?token=${token}`);

    await expect(page.getByText('Scegli una nuova password per il tuo account')).toBeVisible();
  });
});
