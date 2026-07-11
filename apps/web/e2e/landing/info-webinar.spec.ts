import { test, expect } from '@playwright/test';

test.describe('webinar page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/webinar');
  });

  test('page loads with status 200', async ({ page }) => {
    const response = await page.goto('/webinar');

    expect(response?.status()).toBe(200);
  });

  test('displays page heading', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1, name: /webinar formativi/i })).toBeVisible();
  });

  test('displays formazione badge', async ({ page }) => {
    await expect(page.getByText('Formazione')).toBeVisible();
  });

  test('displays subtitle', async ({ page }) => {
    await expect(page.getByText(/webinar gratuiti/i)).toBeVisible();
  });

  test.describe('upcoming webinars', () => {
    test('displays upcoming section heading', async ({ page }) => {
      await expect(page.getByRole('heading', { name: /prossimi webinar/i })).toBeVisible();
    });

    test('displays upcoming webinar cards', async ({ page }) => {
      await expect(page.getByText('Introduzione a Civico Zero Studio')).toBeVisible();
      await expect(page.getByText('Contabilita Condominiale Digitale')).toBeVisible();
      await expect(page.getByText('Assemblee Online e Voto Elettronico')).toBeVisible();
      await expect(page.getByText('Superbonus e Incentivi Fiscali')).toBeVisible();
    });

    test('displays level badges on upcoming cards', async ({ page }) => {
      await expect(page.getByText('Base')).toBeVisible();
      await expect(page.getByText('Avanzato')).toBeVisible();
      await expect(page.getByText('Intermedio')).toBeVisible();
      await expect(page.getByText('Speciale')).toBeVisible();
    });

    test('displays available seats', async ({ page }) => {
      await expect(page.getByText(/45 posti disponibili/i)).toBeVisible();
    });

    test('displays registration buttons', async ({ page }) => {
      const buttons = page.getByRole('button', { name: /iscriviti/i });

      await expect(buttons.first()).toBeVisible();
    });
  });

  test.describe('past webinars', () => {
    test('displays past section heading', async ({ page }) => {
      await expect(page.getByRole('heading', { name: /webinar passati/i })).toBeVisible();
    });

    test('displays past webinar cards', async ({ page }) => {
      await expect(page.getByText('Gestione Ticket e Manutenzioni')).toBeVisible();
      await expect(page.getByText('Sicurezza dei Dati nel Condominio')).toBeVisible();
      await expect(page.getByText('Comunicazione Efficace con i Condomini')).toBeVisible();
      await expect(page.getByText('Onboarding Rapido: da Zero a Operativi')).toBeVisible();
    });

    test('displays attendee counts', async ({ page }) => {
      await expect(page.getByText(/78 partecipanti/i)).toBeVisible();
    });

    test('displays recording buttons', async ({ page }) => {
      const buttons = page.getByRole('button', { name: /guarda la registrazione/i });

      await expect(buttons.first()).toBeVisible();
    });
  });
});
