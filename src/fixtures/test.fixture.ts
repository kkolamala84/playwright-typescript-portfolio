import { test as base, expect, type BrowserContext, type Page } from '@playwright/test';
import { loadEnvConfig, proxyFromEnv, type EnvConfig } from '../config/env';
import { ensureAuthState } from '../helpers/auth.helper';
import { DummyJsonApi } from '../api/DummyJsonApi';
import { LoginPage } from '../pages/LoginPage';
import { InventoryPage } from '../pages/InventoryPage';
import { CartPage } from '../pages/CartPage';
import { CheckoutPage } from '../pages/CheckoutPage';
import { ProductDetailsPage } from '../pages/ProductDetailsPage';
import { WidgetsPage } from '../pages/WidgetsPage';

interface Fixtures {
  envConfig: EnvConfig;
  /** Fresh, unauthenticated page (login tests). */
  cleanPage: Page;
  loginPage: LoginPage;
  /** Page already signed in as standard_user via race-safe storageState. */
  authenticatedPage: Page;
  /** Factory for multi-user flows: asUser('problem') -> signed-in Page. */
  asUser: (userKey: string) => Promise<Page>;
  inventoryPage: InventoryPage;
  productDetailsPage: ProductDetailsPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
  widgetsPage: WidgetsPage;
  /** Authenticated DummyJSON client (API login fixture). */
  apiClient: DummyJsonApi;
  anonymousApiClient: DummyJsonApi;
}

export const test = base.extend<Fixtures>({
  envConfig: async ({}, use) => {
    await use(loadEnvConfig());
  },

  cleanPage: async ({ browser, envConfig }, use) => {
    const context = await browser.newContext({ baseURL: envConfig.baseURL, proxy: proxyFromEnv() });
    const page = await context.newPage();
    await use(page);
    await context.close();
  },

  loginPage: async ({ cleanPage }, use) => {
    await use(new LoginPage(cleanPage));
  },

  authenticatedPage: async ({ browser, envConfig }, use) => {
    const storageState = await ensureAuthState(browser, 'standard');
    const context = await browser.newContext({ baseURL: envConfig.baseURL, storageState, proxy: proxyFromEnv() });
    const page = await context.newPage();
    await use(page);
    await context.close();
  },

  asUser: async ({ browser, envConfig }, use) => {
    const contexts: BrowserContext[] = [];
    await use(async (userKey: string) => {
      const storageState = await ensureAuthState(browser, userKey);
      const context = await browser.newContext({ baseURL: envConfig.baseURL, storageState, proxy: proxyFromEnv() });
      contexts.push(context);
      return context.newPage();
    });
    for (const context of contexts) await context.close();
  },

  inventoryPage: async ({ authenticatedPage }, use) => {
    await use(new InventoryPage(authenticatedPage));
  },
  productDetailsPage: async ({ authenticatedPage }, use) => {
    await use(new ProductDetailsPage(authenticatedPage));
  },
  cartPage: async ({ authenticatedPage }, use) => {
    await use(new CartPage(authenticatedPage));
  },
  checkoutPage: async ({ authenticatedPage }, use) => {
    await use(new CheckoutPage(authenticatedPage));
  },
  widgetsPage: async ({ cleanPage }, use) => {
    await use(new WidgetsPage(cleanPage));
  },

  apiClient: async ({}, use) => {
    const client = await DummyJsonApi.authenticated();
    await use(client);
    await client.dispose();
  },
  anonymousApiClient: async ({}, use) => {
    const client = await DummyJsonApi.anonymous();
    await use(client);
    await client.dispose();
  },
});

export { expect };
