import { chromium, type FullConfig } from '@playwright/test';
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const API_BASE = 'http://localhost:41002';
const WEB_BASE = 'http://localhost:41003';

const ROLES = ['studio-admin', 'super-admin', 'staff', 'connect-user', 'supplier'] as const;
type Role = (typeof ROLES)[number];

const CREDENTIALS: Record<Role, { email: string; password: string }> = {
  'studio-admin': { email: 'studio-admin@e2e.test', password: 'Test1234!' },
  'super-admin': { email: 'super-admin@e2e.test', password: 'Test1234!' },
  staff: { email: 'staff@e2e.test', password: 'Test1234!' },
  'connect-user': { email: 'condomino@e2e.test', password: 'Test1234!' },
  supplier: { email: 'supplier@e2e.test', password: 'Test1234!' },
};

interface LoginResponse {
  accessToken: string;
}

async function fetchWithRetry(url: string, init: RequestInit): Promise<Response> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, init);
    if (res.status !== 429) {
      return res;
    }
    await new Promise((r) => setTimeout(r, 5000));
  }
  throw new Error(`rate limited after 3 retries: ${url}`);
}

async function loginViaApi(role: Role, savePath: string): Promise<void> {
  const { email, password } = CREDENTIALS[role];

  const res = await fetchWithRetry(`${API_BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, turnstileToken: 'bypass' }),
  });

  if (!res.ok) {
    throw new Error(`API login failed for ${role}: ${String(res.status)}`);
  }

  const data = (await res.json()) as LoginResponse;
  const setCookies = res.headers.getSetCookie();

  const cookies: Array<{
    name: string;
    value: string;
    domain: string;
    path: string;
    httpOnly: boolean;
    secure: boolean;
    sameSite: 'Strict' | 'Lax' | 'None';
    expires: number;
  }> = [];

  for (const raw of setCookies) {
    const parts = raw.split(';').map((s) => s.trim());
    const [nameValue] = parts;
    if (!nameValue) {
      continue;
    }
    const eqIdx = nameValue.indexOf('=');
    if (eqIdx < 0) {
      continue;
    }
    const name = nameValue.slice(0, eqIdx);
    const value = nameValue.slice(eqIdx + 1);

    cookies.push({
      name,
      value,
      domain: 'localhost',
      path: parts.find((p) => p.toLowerCase().startsWith('path='))?.split('=')[1] ?? '/',
      httpOnly: parts.some((p) => p.toLowerCase() === 'httponly'),
      secure: false,
      sameSite: 'Lax',
      expires: Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60,
    });
  }

  const storageState = {
    cookies,
    origins: [
      {
        origin: WEB_BASE,
        localStorage: [{ name: 'accessToken', value: data.accessToken }],
      },
    ],
  };

  writeFileSync(savePath, JSON.stringify(storageState, null, 2));
}

export default async function globalSetup(_config: FullConfig): Promise<void> {
  const backend = process.env.E2E_BACKEND ?? 'real';
  const authDir = path.join(__dirname, '.auth');

  if (existsSync(authDir)) {
    rmSync(authDir, { recursive: true });
  }
  mkdirSync(authDir, { recursive: true });

  if (backend === 'real' || backend === 'all') {
    const repoRoot = path.resolve(__dirname, '../../..');

    console.warn('[global-setup] running prisma migrate + seed...');
    execSync(
      'pnpm --filter @civicozero/api exec dotenv -e .env.test -e .env.test.local -- pnpm prisma migrate deploy',
      { stdio: 'inherit', cwd: repoRoot },
    );
    execSync(
      'pnpm --filter @civicozero/api exec dotenv -e .env.test -e .env.test.local -- pnpm tsx prisma/seed-e2e.ts',
      { stdio: 'inherit', cwd: repoRoot },
    );

    console.warn('[global-setup] logging in all roles via API...');
    for (let i = 0; i < ROLES.length; i++) {
      const role = ROLES[i] as Role;
      if (i > 0) {
        await new Promise((r) => setTimeout(r, 1500));
      }
      await loginViaApi(role, path.join(authDir, `${role}.json`));
      console.warn('[global-setup]', role, 'authenticated');
    }
  }

  if (backend === 'msw' || backend === 'all') {
    console.warn('[global-setup] logging in all roles (msw) via UI...');
    const browser = await chromium.launch();
    for (const role of ROLES) {
      const { email, password } = CREDENTIALS[role];
      const context = await browser.newContext({ baseURL: 'http://localhost:41008' });
      const page = await context.newPage();
      await page.goto('/login');
      await page.locator('#email').fill(email);
      await page.locator('#password').fill(password);
      await page.getByRole('button', { name: 'Accedi', exact: true }).click();
      await page.waitForTimeout(3000);
      await context.storageState({ path: path.join(authDir, `msw-${role}.json`) });
      await context.close();
      console.warn(`[global-setup] ${role} authenticated (msw)`);
    }
    await browser.close();
  }

  console.warn('[global-setup] done');
}
