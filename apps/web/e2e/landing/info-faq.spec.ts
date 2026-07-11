import { test, expect } from '@playwright/test';

test.describe('FAQ page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/faq');
  });

  test('page loads with status 200', async ({ page }) => {
    const response = await page.goto('/faq');

    expect(response?.status()).toBe(200);
  });

  test('displays page heading', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1, name: /domande frequenti/i })).toBeVisible();
  });

  test('displays support badge', async ({ page }) => {
    await expect(page.getByText('Supporto', { exact: true })).toBeVisible();
  });

  test('displays subtitle', async ({ page }) => {
    await expect(page.getByText(/risposte alle domande/i)).toBeVisible();
  });

  test('displays FAQ accordion items', async ({ page }) => {
    await expect(page.getByText(/migrazione dei dati/i)).toBeVisible();
    await expect(page.getByText(/installare un'applicazione/i)).toBeVisible();
    await expect(page.getByText(/sicurezza dei dati/i)).toBeVisible();
    await expect(page.getByText(/piu condomini/i)).toBeVisible();
  });

  test('accordion expands on click to show answer', async ({ page }) => {
    const firstQuestion = page.getByText(/migrazione dei dati/i);

    await firstQuestion.click();
    await expect(page.getByText(/importazione dati/i)).toBeVisible();
  });

  test('accordion collapses on second click', async ({ page }) => {
    const firstQuestion = page.getByText(/migrazione dei dati/i);

    await firstQuestion.click();
    await expect(page.getByText(/importazione dati/i)).toBeVisible();

    await firstQuestion.click();
    await expect(page.getByText(/importazione dati/i)).not.toBeVisible();
  });

  test('only one accordion item is open at a time', async ({ page }) => {
    await page.getByText(/migrazione dei dati/i).click();
    await expect(page.getByText(/importazione dati/i)).toBeVisible();

    await page.getByText(/sicurezza dei dati/i).click();
    await expect(page.getByText(/crittografati sia in transito/i)).toBeVisible();
    await expect(page.getByText(/importazione dati/i)).not.toBeVisible();
  });

  test('displays contact CTA at the bottom', async ({ page }) => {
    await expect(page.getByText(/non hai trovato la risposta/i)).toBeVisible();
    await expect(page.getByRole('main').getByRole('link', { name: /contattaci/i })).toBeVisible();
  });

  test('contact CTA links to /contattaci', async ({ page }) => {
    const link = page.getByRole('main').getByRole('link', { name: /contattaci/i });

    await expect(link).toHaveAttribute('href', '/contattaci');
  });
});
