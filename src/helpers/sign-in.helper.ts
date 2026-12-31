import { expect, type Page } from '@playwright/test';
import type { TestUser } from '../config/env';
import { LoginPage } from '../pages/LoginPage';

/**
 * Sign-in lives here as a helper — deliberately NOT in playwright.config.ts.
 * Config stays declarative (browsers, reporters, timeouts); behaviour lives
 * in helpers/page objects that tests and the auth-state builder can reuse.
 */
export async function signInAs(page: Page, user: TestUser): Promise<void> {
  const login = new LoginPage(page);
  await login.goto();
  await login.login(user.username, user.password);
  // Web-first assertion = the wait. No waitForTimeout, no networkidle guessing.
  await expect(page).toHaveURL(/inventory\.html/);
  await expect(page.getByTestId('title')).toHaveText('Products');
}

export async function signOut(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Open Menu' }).click();
  await page.getByTestId('logout-sidebar-link').click();
  await expect(page.getByTestId('login-button')).toBeVisible();
}
