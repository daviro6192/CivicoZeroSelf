import { test, expect } from '@playwright/test';

test.describe('homepage sections', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test.describe('hero section', () => {
    test('displays main heading with accent highlight', async ({ page }) => {
      await expect(page.getByRole('heading', { level: 1, name: /gestione condominiale/i })).toBeVisible();
      await expect(page.getByText(/senza compromessi/i)).toBeVisible();
    });

    test('displays tagline badge', async ({ page }) => {
      await expect(page.getByText(/piattaforma condominiale/i)).toBeVisible();
    });

    test('displays subtitle text', async ({ page }) => {
      await expect(page.getByText(/trasparente, automatizzata/i)).toBeVisible();
    });

    test('hero CTA "Inizia Gratis" links to registration', async ({ page }) => {
      const cta = page.getByRole('link', { name: /inizia gratis/i }).first();

      await expect(cta).toBeVisible();
      await expect(cta).toHaveAttribute('href', '/registrazione');
    });

    test('hero CTA "Richiedi una Demo" links to contact', async ({ page }) => {
      const demo = page.getByRole('link', { name: /richiedi una demo/i }).first();

      await expect(demo).toBeVisible();
      await expect(demo).toHaveAttribute('href', '/contattaci');
    });
  });

  test.describe('steps section', () => {
    test('displays "Come funziona" subtitle', async ({ page }) => {
      await expect(page.getByText(/come funziona/i)).toBeVisible();
    });

    test('displays three steps: Registrati, Configura, Gestisci', async ({ page }) => {
      await expect(page.getByText('Registrati')).toBeVisible();
      await expect(page.getByText('Configura')).toBeVisible();
      await expect(page.getByText('Gestisci')).toBeVisible();
    });

    test('displays step numbers 01, 02, 03', async ({ page }) => {
      await expect(page.getByText('01', { exact: true })).toBeVisible();
      await expect(page.getByText('02', { exact: true })).toBeVisible();
      await expect(page.getByText('03', { exact: true })).toBeVisible();
    });
  });

  test.describe('features section', () => {
    test('displays features section heading', async ({ page }) => {
      await expect(page.getByRole('heading', { name: /tutto.*in un unico posto/i })).toBeVisible();
    });

    test('displays at least 8 feature cards', async ({ page }) => {
      const featureTitles = [
        'Dashboard Intelligente',
        'Contabilita Automatica',
        'Archivio Digitale',
        'Ticketing Integrato',
        'AI che Lavora per Te',
        'Assemblee Digitali',
        'Manutenzioni',
        'Sicurezza Totale',
      ];

      for (const title of featureTitles) {
        await expect(page.getByRole('heading', { name: title })).toBeVisible();
      }
    });
  });

  test.describe('platform section', () => {
    test('displays platform heading', async ({ page }) => {
      await expect(page.getByRole('heading', { name: /due anime.*un sistema/i })).toBeVisible();
    });

    test('displays Studio block with title and features', async ({ page }) => {
      await expect(page.getByRole('heading', { name: 'Studio' })).toBeVisible();
      await expect(page.getByText(/per l'amministratore/i)).toBeVisible();
      await expect(page.getByRole('link', { name: /esplora studio/i })).toBeVisible();
    });

    test('displays Connect block with title and features', async ({ page }) => {
      await expect(page.getByRole('heading', { name: 'Connect' })).toBeVisible();
      await expect(page.getByText(/per il condomino/i)).toBeVisible();
      await expect(page.getByRole('link', { name: /esplora connect/i })).toBeVisible();
    });
  });

  test.describe('testimonials section', () => {
    test('displays testimonials heading', async ({ page }) => {
      await expect(page.getByRole('heading', { name: /chi ci ha scelto/i })).toBeVisible();
    });

    test('displays at least 3 testimonial cards with company names', async ({ page }) => {
      await expect(page.getByText('Studio Rossi & Partners')).toBeVisible();
      await expect(page.getByText('Gestioni Immobiliari Verdi')).toBeVisible();
      await expect(page.getByText('Amministrazioni Napoli Sud')).toBeVisible();
    });

    test('displays testimonial quotes', async ({ page }) => {
      await expect(page.getByText(/dimezzato il tempo/i)).toBeVisible();
    });

    test('displays buildings count badges', async ({ page }) => {
      await expect(page.getByText('15 immobili')).toBeVisible();
      await expect(page.getByText('8 immobili')).toBeVisible();
      await expect(page.getByText('22 immobili')).toBeVisible();
    });
  });

  test.describe('CTA section', () => {
    test('displays CTA heading', async ({ page }) => {
      await expect(page.getByRole('heading', { name: /pronto a rivoluzionare/i })).toBeVisible();
    });

    test('displays CTA description', async ({ page }) => {
      await expect(page.getByText(/inizia gratis.*senza carta di credito/i)).toBeVisible();
    });

    test('CTA primary button links to registration', async ({ page }) => {
      const ctaLink = page.getByRole('link', { name: /inizia gratis ora/i });

      await expect(ctaLink).toBeVisible();
      await expect(ctaLink).toHaveAttribute('href', '/registrazione');
    });

    test('CTA secondary button links to contact', async ({ page }) => {
      const secondaryLink = page.getByRole('link', { name: /parla con noi/i });

      await expect(secondaryLink).toBeVisible();
      await expect(secondaryLink).toHaveAttribute('href', '/contattaci');
    });
  });
});
