import { test, expect } from '@playwright/test';

test.describe('privacy policy page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/privacy');
  });

  test('page loads with status 200', async ({ page }) => {
    const response = await page.goto('/privacy');

    expect(response?.status()).toBe(200);
  });

  test('displays page heading', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1, name: /privacy policy/i })).toBeVisible();
  });

  test('displays GDPR subtitle', async ({ page }) => {
    await expect(page.getByText(/regolamento ue 2016\/679/i)).toBeVisible();
  });

  test('displays section 1 - Titolare del trattamento', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /1\. titolare del trattamento/i })).toBeVisible();
    await expect(page.getByText(/civico zero s\.r\.l/i)).toBeVisible();
    await expect(page.getByText(/privacy@civicozero\.it/i).first()).toBeVisible();
  });

  test('displays section 2 - Dati raccolti', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /2\. dati raccolti/i })).toBeVisible();
    await expect(page.getByText(/dati identificativi/i)).toBeVisible();
    await expect(page.getByText(/dati di navigazione/i)).toBeVisible();
    await expect(page.getByText(/dati condominiali/i)).toBeVisible();
    await expect(page.getByText(/dati di pagamento/i)).toBeVisible();
  });

  test('displays section 3 - Finalita', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /3\. finalit/i })).toBeVisible();
    await expect(page.getByText(/erogazione del servizio/i)).toBeVisible();
  });

  test('displays section 4 - Base giuridica', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /4\. base giuridica/i })).toBeVisible();
    await expect(page.getByText(/art\. 6\.1\.b/i)).toBeVisible();
  });

  test('displays section 5 - Conservazione', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /5\. conservazione/i })).toBeVisible();
  });

  test('displays section 6 - Diritti interessato', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /6\. diritti/i })).toBeVisible();
    await expect(page.getByText(/accesso, rettifica e cancellazione/i)).toBeVisible();
    await expect(page.getByText(/portabilit/i)).toBeVisible();
  });

  test('displays last update date', async ({ page }) => {
    await expect(page.getByText(/ultimo aggiornamento/i)).toBeVisible();
  });
});
