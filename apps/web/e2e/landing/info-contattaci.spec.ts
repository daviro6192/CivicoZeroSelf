import { test, expect } from '@playwright/test';

test.describe('contact page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/contattaci');
  });

  test('page loads with status 200', async ({ page }) => {
    const response = await page.goto('/contattaci');

    expect(response?.status()).toBe(200);
  });

  test('displays page heading', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1, name: /contattaci/i })).toBeVisible();
  });

  test('displays contact badge', async ({ page }) => {
    await expect(page.getByText('Contatti')).toBeVisible();
  });

  test('displays subtitle', async ({ page }) => {
    await expect(page.getByText(/compila il modulo/i)).toBeVisible();
  });

  test.describe('contact form', () => {
    test('displays form heading', async ({ page }) => {
      await expect(page.getByRole('heading', { name: /inviaci un messaggio/i })).toBeVisible();
    });

    test('displays name input with required indicator', async ({ page }) => {
      await expect(page.getByText(/nome e cognome/i)).toBeVisible();
      await expect(page.getByPlaceholder('Mario Rossi')).toBeVisible();
    });

    test('displays email input', async ({ page }) => {
      await expect(page.getByPlaceholder('mario@email.com')).toBeVisible();
    });

    test('displays phone input', async ({ page }) => {
      await expect(page.getByPlaceholder('+39 333 123 4567')).toBeVisible();
    });

    test('displays message textarea', async ({ page }) => {
      await expect(page.getByPlaceholder(/descrivi la tua richiesta/i)).toBeVisible();
    });

    test('displays submit button', async ({ page }) => {
      await expect(page.getByRole('button', { name: /invia messaggio/i })).toBeVisible();
    });
  });

  test.describe('contact info cards', () => {
    test('displays email contact info', async ({ page }) => {
      await expect(page.getByText('info@civicozero.app')).toBeVisible();
    });

    test('displays phone contact info', async ({ page }) => {
      await expect(page.getByText('+39 02 1234 5678')).toBeVisible();
    });

    test('displays address contact info', async ({ page }) => {
      await expect(page.getByText(/via monte napoleone/i)).toBeVisible();
    });
  });

  test.describe('support hours', () => {
    test('displays support hours heading', async ({ page }) => {
      await expect(page.getByText(/orari di supporto/i)).toBeVisible();
    });

    test('displays weekday hours', async ({ page }) => {
      await expect(page.getByText(/9:00 - 18:00/i).first()).toBeVisible();
    });

    test('displays sunday as closed', async ({ page }) => {
      await expect(page.getByText('Chiuso')).toBeVisible();
    });
  });
});
