import { test as base, type Page } from '@playwright/test';
import { ApiClient } from './helpers/api';
import * as mailpit from './helpers/mailpit';

type E2eFixtures = {
  apiClient: ApiClient;
  mailpit: typeof mailpit;
  studioAdminPage: Page;
  connectUserPage: Page;
  supplierPage: Page;
  staffPage: Page;
  superAdminPage: Page;
};

export const test = base.extend<E2eFixtures>({
  apiClient: async ({}, use) => {
    const client = new ApiClient();
    await client.init();
    await client.loginAs('studio-admin');
    await use(client);
    await client.dispose();
  },

  mailpit: async ({}, use) => {
    await use(mailpit);
  },

  studioAdminPage: async ({ browser }, use) => {
    const context = await browser.newContext({
      storageState: 'e2e/.auth/studio-admin.json',
    });
    const page = await context.newPage();
    await use(page);
    await context.close();
  },

  connectUserPage: async ({ browser }, use) => {
    const context = await browser.newContext({
      storageState: 'e2e/.auth/connect-user.json',
    });
    const page = await context.newPage();
    await use(page);
    await context.close();
  },

  supplierPage: async ({ browser }, use) => {
    const context = await browser.newContext({
      storageState: 'e2e/.auth/supplier.json',
    });
    const page = await context.newPage();
    await use(page);
    await context.close();
  },

  staffPage: async ({ browser }, use) => {
    const context = await browser.newContext({
      storageState: 'e2e/.auth/staff.json',
    });
    const page = await context.newPage();
    await use(page);
    await context.close();
  },

  superAdminPage: async ({ browser }, use) => {
    const context = await browser.newContext({
      storageState: 'e2e/.auth/super-admin.json',
    });
    const page = await context.newPage();
    await use(page);
    await context.close();
  },
});

export { expect } from '@playwright/test';
