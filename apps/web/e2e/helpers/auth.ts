import type { Page } from '@playwright/test';

export type Role = 'studio-admin' | 'super-admin' | 'staff' | 'connect-user' | 'supplier';

export const CREDENTIALS: Record<Role, { email: string; password: string }> = {
  'studio-admin': { email: 'studio-admin@e2e.test', password: 'Test1234!' },
  'super-admin': { email: 'super-admin@e2e.test', password: 'Test1234!' },
  staff: { email: 'staff@e2e.test', password: 'Test1234!' },
  'connect-user': { email: 'condomino@e2e.test', password: 'Test1234!' },
  supplier: { email: 'supplier@e2e.test', password: 'Test1234!' },
};

export const LANDING_URL: Record<Role, string> = {
  'studio-admin': '/studio/dashboard',
  'super-admin': '/admin/dashboard',
  staff: '/studio/dashboard',
  'connect-user': '/connect/home',
  supplier: '/fornitore/dashboard',
};

export async function loginAs(page: Page, role: Role): Promise<void> {
  const { email, password } = CREDENTIALS[role];
  await page.goto('/login');
  await page.locator('#email').fill(email);
  await page.locator('#password').fill(password);
  await page.getByRole('button', { name: 'Accedi', exact: true }).click();
  await page.waitForURL(`**${LANDING_URL[role]}`, { timeout: 15_000 });
}

export async function logout(page: Page): Promise<void> {
  await page.evaluate(() => {
    localStorage.removeItem('refreshToken');
    sessionStorage.clear();
  });
  await page.goto('/login');
}
