import type { Page } from '@playwright/test';

/** Shared navigation behaviour. Assertions stay in tests, not page objects. */
export abstract class BasePage {
  protected constructor(protected readonly page: Page) {}

  async gotoPath(path: string): Promise<void> {
    // 'domcontentloaded' + a web-first assertion in the test is faster and
    // more reliable than waiting for 'networkidle' (analytics/long-polling
    // can keep a page "busy" forever).
    await this.page.goto(path, { waitUntil: 'domcontentloaded' });
  }
}
