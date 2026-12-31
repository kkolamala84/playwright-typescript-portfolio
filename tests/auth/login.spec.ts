import { test, expect } from '../../src/fixtures/test.fixture';
import { userByKey } from '../../src/config/env';
import { InventoryPage } from '../../src/pages/InventoryPage';
import { signOut } from '../../src/helpers/sign-in.helper';

/** Team Alpha · Feature: login · TC-001..TC-008 */
test.describe('Authentication', () => {
  test('TC-001 standard user signs in and lands on Products',
    { tag: ['@smoke', '@p1', '@regression', '@team-alpha', '@feature-login'] },
    async ({ loginPage, cleanPage, envConfig }) => {
      // Arrange
      const user = userByKey(envConfig, 'standard');
      await loginPage.goto();
      // Act
      await loginPage.login(user.username, user.password);
      // Assert
      await expect(cleanPage).toHaveURL(/inventory\.html/);
      await expect(cleanPage.getByTestId('title')).toHaveText('Products');
    });

  test('TC-002 locked out user sees the locked error',
    { tag: ['@p1', '@regression', '@team-alpha', '@feature-login'] },
    async ({ loginPage, envConfig }) => {
      // Arrange
      const user = userByKey(envConfig, 'locked');
      await loginPage.goto();
      // Act
      await loginPage.login(user.username, user.password);
      // Assert
      await expect(loginPage.error).toContainText('Sorry, this user has been locked out.');
    });

  test('TC-003 wrong password is rejected',
    { tag: ['@regression', '@team-alpha', '@feature-login'] },
    async ({ loginPage, envConfig }) => {
      // Arrange
      const user = userByKey(envConfig, 'standard');
      await loginPage.goto();
      // Act
      await loginPage.login(user.username, 'not-the-password');
      // Assert
      await expect(loginPage.error).toContainText(
        'Username and password do not match any user in this service',
      );
    });

  test('TC-004 empty username shows a required error',
    { tag: ['@team-alpha', '@feature-login'] },
    async ({ loginPage, envConfig }) => {
      // Arrange
      await loginPage.goto();
      // Act
      await loginPage.login('', userByKey(envConfig, 'standard').password);
      // Assert
      await expect(loginPage.error).toContainText('Username is required');
    });

  test('TC-005 empty password shows a required error',
    { tag: ['@team-alpha', '@feature-login'] },
    async ({ loginPage, envConfig }) => {
      // Arrange
      const user = userByKey(envConfig, 'standard');
      await loginPage.goto();
      // Act
      await loginPage.login(user.username, '');
      // Assert
      await expect(loginPage.error).toContainText('Password is required');
    });

  test('TC-006 unauthenticated deep link to inventory is blocked',
    { tag: ['@p1', '@regression', '@team-alpha', '@feature-login'] },
    async ({ cleanPage, loginPage }) => {
      // Arrange: no storageState in this context
      // Act
      await cleanPage.goto('/inventory.html');
      // Assert
      await expect(loginPage.error).toContainText(
        "You can only access '/inventory.html' when you are logged in.",
      );
    });

  test('TC-007 signed-in user can log out',
    { tag: ['@p1', '@regression', '@team-alpha', '@feature-login'] },
    async ({ authenticatedPage, inventoryPage }) => {
      // Arrange
      await inventoryPage.goto();
      await expect(inventoryPage.title).toHaveText('Products');
      // Act
      await signOut(authenticatedPage);
      // Assert
      await expect(authenticatedPage.getByTestId('login-button')).toBeVisible();
    });

  test('TC-008 multi-user: two roles hold independent sessions at once',
    { tag: ['@p1', '@regression', '@team-alpha', '@feature-login'] },
    async ({ asUser }) => {
      // Arrange: two users, two browser contexts, created in parallel
      const [problemPage, visualPage] = await Promise.all([asUser('problem'), asUser('visual')]);
      const problemInventory = new InventoryPage(problemPage);
      const visualInventory = new InventoryPage(visualPage);
      // Act
      await Promise.all([problemInventory.goto(), visualInventory.goto()]);
      // Assert: both authenticated, sessions do not bleed into each other
      await expect(problemInventory.title).toHaveText('Products');
      await expect(visualInventory.title).toHaveText('Products');
      const problemCookies = await problemPage.context().cookies();
      const visualCookies = await visualPage.context().cookies();
      expect(problemCookies.find((c) => c.name === 'session-username')?.value).toBe('problem_user');
      expect(visualCookies.find((c) => c.name === 'session-username')?.value).toBe('visual_user');
    });
});
