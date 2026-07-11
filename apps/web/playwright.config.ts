import { defineConfig, devices } from '@playwright/test';
import path from 'node:path';

const backend = (process.env.E2E_BACKEND ?? 'real') as 'real' | 'msw' | 'all';
const includeReal = backend === 'real' || backend === 'all';
const includeMsw = backend === 'msw' || backend === 'all';

const REAL_BASE = 'http://localhost:41003';
const MSW_BASE = 'http://localhost:41008';
const API_BASE = 'http://localhost:41002';

const webServer: Array<{
  command: string;
  url: string;
  reuseExistingServer: boolean;
  timeout: number;
  env?: Record<string, string>;
}> = [];

if (includeReal) {
  webServer.push(
    {
      command: 'pnpm --filter @civicozero/api exec dotenv -e .env.test -e .env.test.local -- pnpm dev',
      url: `${API_BASE}/api/v1/cms/pages`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: `dotenv -e .env.test -- pnpm next dev --port 41003`,
      url: REAL_BASE,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: { NEXT_PUBLIC_MOCK_API: 'false', API_URL: API_BASE },
    },
  );
}

if (includeMsw) {
  webServer.push({
    command: `dotenv -e .env.test -- pnpm next dev --port 41008`,
    url: MSW_BASE,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: { NEXT_PUBLIC_MOCK_API: 'true', API_URL: API_BASE },
  });
}

const projects: Array<{
  name: string;
  use: Record<string, unknown>;
  testMatch?: RegExp;
}> = [];

if (includeReal) {
  projects.push(
    {
      name: 'real-public',
      use: { ...devices['Desktop Chrome'], baseURL: REAL_BASE },
      testMatch: /e2e\/(landing|auth)\/.*(?<!\.msw)\.spec\.ts$/,
    },
    {
      name: 'real-studio-admin',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: REAL_BASE,
        storageState: path.join(__dirname, 'e2e/.auth/studio-admin.json'),
      },
      testMatch: /e2e\/studio\/.*(?<!\.msw)\.spec\.ts$/,
    },
    {
      name: 'real-connect-user',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: REAL_BASE,
        storageState: path.join(__dirname, 'e2e/.auth/connect-user.json'),
      },
      testMatch: /e2e\/connect\/.*(?<!\.msw)\.spec\.ts$/,
    },
    {
      name: 'real-supplier',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: REAL_BASE,
        storageState: path.join(__dirname, 'e2e/.auth/supplier.json'),
      },
      testMatch: /e2e\/fornitore\/.*(?<!\.msw)\.spec\.ts$/,
    },
    {
      name: 'real-staff',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: REAL_BASE,
        storageState: path.join(__dirname, 'e2e/.auth/staff.json'),
      },
      testMatch: /e2e\/staff\/.*(?<!\.msw)\.spec\.ts$/,
    },
    {
      name: 'real-super-admin',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: REAL_BASE,
        storageState: path.join(__dirname, 'e2e/.auth/super-admin.json'),
      },
      testMatch: /e2e\/admin\/.*(?<!\.msw)\.spec\.ts$/,
    },
    {
      name: 'real-cross',
      use: { ...devices['Desktop Chrome'], baseURL: REAL_BASE },
      testMatch: /e2e\/errors\/.*(?<!\.msw)\.spec\.ts$/,
    },
  );
}

if (includeMsw) {
  projects.push(
    {
      name: 'msw-public',
      use: { ...devices['Desktop Chrome'], baseURL: MSW_BASE },
      testMatch: /e2e\/(landing|auth)\/.*\.msw\.spec\.ts$/,
    },
    {
      name: 'msw-studio-admin',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: MSW_BASE,
        storageState: path.join(__dirname, 'e2e/.auth/msw-studio-admin.json'),
      },
      testMatch: /e2e\/studio\/.*\.msw\.spec\.ts$/,
    },
    {
      name: 'msw-connect-user',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: MSW_BASE,
        storageState: path.join(__dirname, 'e2e/.auth/msw-connect-user.json'),
      },
      testMatch: /e2e\/connect\/.*\.msw\.spec\.ts$/,
    },
    {
      name: 'msw-admin',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: MSW_BASE,
        storageState: path.join(__dirname, 'e2e/.auth/msw-super-admin.json'),
      },
      testMatch: /e2e\/admin\/.*\.msw\.spec\.ts$/,
    },
  );
}

export default defineConfig({
  testDir: './e2e',
  globalSetup: require.resolve('./e2e/global-setup'),
  globalTeardown: require.resolve('./e2e/global-teardown'),
  timeout: 30_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [['html', { open: 'never' }], ['list']],
  use: {
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  webServer,
  projects,
});
