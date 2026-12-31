import type { Page } from '@playwright/test';

/** Reusable network-mocking helpers (page.route). */
export async function mockJson(
  page: Page,
  urlPattern: string,
  body: unknown,
  status = 200,
): Promise<void> {
  await page.route(urlPattern, async (route) => {
    await route.fulfill({
      status,
      contentType: 'application/json',
      body: JSON.stringify(body),
    });
  });
}

export async function mockDelayedJson(
  page: Page,
  urlPattern: string,
  body: unknown,
  delayMs: number,
): Promise<void> {
  await page.route(urlPattern, async (route) => {
    await new Promise((r) => setTimeout(r, delayMs));
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
}

/** Speed + determinism: block images/fonts a test does not assert on. */
export async function blockStaticAssets(page: Page): Promise<void> {
  await page.route('**/*.{png,jpg,jpeg,gif,svg,woff,woff2}', (route) => route.abort());
}
