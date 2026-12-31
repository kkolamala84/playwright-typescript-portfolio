import { test, expect } from '../../src/fixtures/test.fixture';
import { expectNoSeriousA11yViolations } from '../../src/helpers/accessibility.helper';

/**
 * Team Gamma · Feature: accessibility · TC-051..TC-055
 * Axe WCAG 2.0/2.1 A+AA scans. Policy: fail on critical/serious
 * violations; the full Axe result is attached to the report.
 * Run only these with: TEST_TYPE=Accessibility npm test
 *                  or: npm run test:accessibility
 */
test.describe('Accessibility (Axe)', () => {
  test('TC-051 login page has no serious accessibility violations',
    { tag: ['@smoke', '@p1', '@regression', '@accessibility', '@team-gamma', '@feature-accessibility'] },
    async ({ loginPage, cleanPage }, testInfo) => {
      // Arrange
      await loginPage.goto();
      await expect(loginPage.loginButton).toBeVisible();
      // Act + Assert
      await expectNoSeriousA11yViolations(cleanPage, testInfo);
    });

  test('TC-052 inventory page has no serious accessibility violations',
    { tag: ['@p1', '@regression', '@accessibility', '@team-gamma', '@feature-accessibility'] },
    async ({ inventoryPage, authenticatedPage }, testInfo) => {
      // Arrange
      await inventoryPage.goto();
      await expect(inventoryPage.items).toHaveCount(6);
      // Act + Assert
      await expectNoSeriousA11yViolations(authenticatedPage, testInfo);
    });

  test('TC-053 cart page has no serious accessibility violations',
    { tag: ['@regression', '@accessibility', '@team-gamma', '@feature-accessibility'] },
    async ({ inventoryPage, cartPage, authenticatedPage }, testInfo) => {
      // Arrange
      await inventoryPage.goto();
      await inventoryPage.addToCart('Sauce Labs Backpack');
      await inventoryPage.header.openCart();
      await expect(cartPage.items).toHaveCount(1);
      // Act + Assert
      await expectNoSeriousA11yViolations(authenticatedPage, testInfo);
    });

  test('TC-054 checkout information page has no serious accessibility violations',
    { tag: ['@regression', '@accessibility', '@team-gamma', '@feature-accessibility'] },
    async ({ inventoryPage, cartPage, checkoutPage, authenticatedPage }, testInfo) => {
      // Arrange
      await inventoryPage.goto();
      await inventoryPage.addToCart('Sauce Labs Backpack');
      await inventoryPage.header.openCart();
      await cartPage.checkout();
      await expect(checkoutPage.firstName).toBeVisible();
      // Act + Assert
      await expectNoSeriousA11yViolations(authenticatedPage, testInfo);
    });

  test('TC-055 product details page has no serious accessibility violations',
    { tag: ['@regression', '@accessibility', '@team-gamma', '@feature-accessibility'] },
    async ({ inventoryPage, productDetailsPage, authenticatedPage }, testInfo) => {
      // Arrange
      await inventoryPage.goto();
      await inventoryPage.openProduct('Sauce Labs Backpack');
      await expect(productDetailsPage.name).toBeVisible();
      // Act + Assert
      await expectNoSeriousA11yViolations(authenticatedPage, testInfo);
    });
});
