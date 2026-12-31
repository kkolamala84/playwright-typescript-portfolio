import { test, expect } from '../../src/fixtures/test.fixture';
import type { InventoryPage } from '../../src/pages/InventoryPage';
import type { CartPage } from '../../src/pages/CartPage';

/** Team Beta · Feature: checkout · TC-027..TC-034 */

async function arrangeCheckout(
  inventoryPage: InventoryPage,
  cartPage: CartPage,
  products: string[],
): Promise<void> {
  await inventoryPage.goto();
  for (const product of products) await inventoryPage.addToCart(product);
  await inventoryPage.header.openCart();
  await cartPage.checkout();
}

test.describe('Checkout', () => {
  test('TC-027 happy path completes an order',
    { tag: ['@smoke', '@p1', '@regression', '@team-beta', '@feature-checkout'] },
    async ({ inventoryPage, cartPage, checkoutPage, envConfig }) => {
      // Arrange
      await arrangeCheckout(inventoryPage, cartPage, ['Sauce Labs Backpack']);
      // Act
      await checkoutPage.continueToOverview(envConfig.testData.checkout);
      await checkoutPage.finish();
      // Assert
      await expect(checkoutPage.completeHeader).toHaveText('Thank you for your order!');
    });

  test('TC-028 overview totals add up: subtotal + tax = total',
    { tag: ['@p1', '@regression', '@team-beta', '@feature-checkout'] },
    async ({ inventoryPage, cartPage, checkoutPage, envConfig }) => {
      // Arrange
      await arrangeCheckout(inventoryPage, cartPage, [
        'Sauce Labs Backpack',
        'Sauce Labs Bike Light',
      ]);
      // Act
      await checkoutPage.continueToOverview(envConfig.testData.checkout);
      const { subtotal, tax, total } = await checkoutPage.totals();
      // Assert
      expect(subtotal).toBeCloseTo(39.98, 2);
      expect(subtotal + tax).toBeCloseTo(total, 2);
    });

  test('TC-029 missing first name is validated',
    { tag: ['@regression', '@team-beta', '@feature-checkout'] },
    async ({ inventoryPage, cartPage, checkoutPage }) => {
      // Arrange
      await arrangeCheckout(inventoryPage, cartPage, ['Sauce Labs Onesie']);
      // Act
      await checkoutPage.fillInfo({ lastName: 'Kolamala', postalCode: '98052' });
      await checkoutPage.continueButton.click();
      // Assert
      await expect(checkoutPage.error).toContainText('First Name is required');
    });

  test('TC-030 missing last name is validated',
    { tag: ['@team-beta', '@feature-checkout'] },
    async ({ inventoryPage, cartPage, checkoutPage }) => {
      // Arrange
      await arrangeCheckout(inventoryPage, cartPage, ['Sauce Labs Onesie']);
      // Act
      await checkoutPage.fillInfo({ firstName: 'Krishna', postalCode: '98052' });
      await checkoutPage.continueButton.click();
      // Assert
      await expect(checkoutPage.error).toContainText('Last Name is required');
    });

  test('TC-031 missing postal code is validated',
    { tag: ['@team-beta', '@feature-checkout'] },
    async ({ inventoryPage, cartPage, checkoutPage }) => {
      // Arrange
      await arrangeCheckout(inventoryPage, cartPage, ['Sauce Labs Onesie']);
      // Act
      await checkoutPage.fillInfo({ firstName: 'Krishna', lastName: 'Kolamala' });
      await checkoutPage.continueButton.click();
      // Assert
      await expect(checkoutPage.error).toContainText('Postal Code is required');
    });

  test('TC-032 cancelling checkout returns to the cart',
    { tag: ['@regression', '@team-beta', '@feature-checkout'] },
    async ({ inventoryPage, cartPage, checkoutPage, authenticatedPage }) => {
      // Arrange
      await arrangeCheckout(inventoryPage, cartPage, ['Sauce Labs Backpack']);
      // Act
      await checkoutPage.cancelButton.click();
      // Assert
      await expect(authenticatedPage).toHaveURL(/cart\.html/);
      await expect(cartPage.items).toHaveCount(1);
    });

  test('TC-033 two-item order shows the complete page',
    { tag: ['@smoke', '@regression', '@team-beta', '@feature-checkout'] },
    async ({ inventoryPage, cartPage, checkoutPage, envConfig, authenticatedPage }) => {
      // Arrange
      await arrangeCheckout(inventoryPage, cartPage, [
        'Sauce Labs Fleece Jacket',
        'Sauce Labs Bolt T-Shirt',
      ]);
      // Act
      await checkoutPage.continueToOverview(envConfig.testData.checkout);
      await checkoutPage.finish();
      // Assert
      await expect(authenticatedPage).toHaveURL(/checkout-complete\.html/);
      await expect(checkoutPage.completeHeader).toHaveText('Thank you for your order!');
      await expect(checkoutPage.backHomeButton).toBeVisible();
    });

  test('TC-034 cart is empty after finishing and going home',
    { tag: ['@regression', '@team-beta', '@feature-checkout'] },
    async ({ inventoryPage, cartPage, checkoutPage, envConfig }) => {
      // Arrange
      await arrangeCheckout(inventoryPage, cartPage, ['Sauce Labs Backpack']);
      await checkoutPage.continueToOverview(envConfig.testData.checkout);
      await checkoutPage.finish();
      // Act
      await checkoutPage.backHome();
      // Assert
      await expect(inventoryPage.header.cartBadge).toHaveCount(0);
      await inventoryPage.header.openCart();
      await expect(cartPage.items).toHaveCount(0);
    });
});
