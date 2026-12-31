import { test, expect } from '../../src/fixtures/test.fixture';

/** Team Beta · Feature: cart · TC-019..TC-026 */
test.describe('Cart', () => {
  test('TC-019 empty cart shows no items',
    { tag: ['@regression', '@team-beta', '@feature-cart'] },
    async ({ cartPage }) => {
      // Arrange / Act
      await cartPage.goto();
      // Assert
      await expect(cartPage.title).toHaveText('Your Cart');
      await expect(cartPage.items).toHaveCount(0);
    });

  test('TC-020 cart lists both added items',
    { tag: ['@smoke', '@p1', '@regression', '@team-beta', '@feature-cart'] },
    async ({ inventoryPage, cartPage }) => {
      // Arrange
      await inventoryPage.goto();
      await inventoryPage.addToCart('Sauce Labs Backpack');
      await inventoryPage.addToCart('Sauce Labs Bike Light');
      // Act
      await inventoryPage.header.openCart();
      // Assert
      await expect(cartPage.items).toHaveCount(2);
      await expect(cartPage.itemNames).toContainText(['Sauce Labs Backpack', 'Sauce Labs Bike Light']);
    });

  test('TC-021 removing an item from the cart updates the list',
    { tag: ['@p1', '@regression', '@team-beta', '@feature-cart'] },
    async ({ inventoryPage, cartPage }) => {
      // Arrange
      await inventoryPage.goto();
      await inventoryPage.addToCart('Sauce Labs Backpack');
      await inventoryPage.addToCart('Sauce Labs Onesie');
      await inventoryPage.header.openCart();
      // Act
      await cartPage.removeItem('Sauce Labs Onesie');
      // Assert
      await expect(cartPage.items).toHaveCount(1);
      await expect(cartPage.itemNames).toHaveText(['Sauce Labs Backpack']);
      await expect(cartPage.header.cartBadge).toHaveText('1');
    });

  test('TC-022 continue shopping returns to inventory',
    { tag: ['@team-beta', '@feature-cart'] },
    async ({ cartPage, inventoryPage, authenticatedPage }) => {
      // Arrange
      await cartPage.goto();
      // Act
      await cartPage.continueShopping();
      // Assert
      await expect(authenticatedPage).toHaveURL(/inventory\.html/);
      await expect(inventoryPage.items).toHaveCount(6);
    });

  test('TC-023 cart survives a page reload',
    { tag: ['@regression', '@team-beta', '@feature-cart'] },
    async ({ inventoryPage, cartPage, authenticatedPage }) => {
      // Arrange
      await inventoryPage.goto();
      await inventoryPage.addToCart('Sauce Labs Fleece Jacket');
      await inventoryPage.header.openCart();
      // Act
      await authenticatedPage.reload({ waitUntil: 'domcontentloaded' });
      // Assert
      await expect(cartPage.itemNames).toHaveText(['Sauce Labs Fleece Jacket']);
    });

  test('TC-024 checkout button opens checkout information',
    { tag: ['@smoke', '@regression', '@team-beta', '@feature-cart'] },
    async ({ inventoryPage, cartPage, authenticatedPage }) => {
      // Arrange
      await inventoryPage.goto();
      await inventoryPage.addToCart('Sauce Labs Backpack');
      await inventoryPage.header.openCart();
      // Act
      await cartPage.checkout();
      // Assert
      await expect(authenticatedPage).toHaveURL(/checkout-step-one\.html/);
      await expect(authenticatedPage.getByTestId('title')).toHaveText('Checkout: Your Information');
    });

  test('TC-025 cart shows the correct item price',
    { tag: ['@team-beta', '@feature-cart'] },
    async ({ inventoryPage, cartPage, authenticatedPage }) => {
      // Arrange
      await inventoryPage.goto();
      await inventoryPage.addToCart('Sauce Labs Bolt T-Shirt');
      // Act
      await inventoryPage.header.openCart();
      // Assert
      await expect(cartPage.items).toHaveCount(1);
      await expect(authenticatedPage.getByTestId('inventory-item-price')).toHaveText('$15.99');
    });

  test('TC-026 badge matches quantity after an add/remove sequence',
    { tag: ['@regression', '@team-beta', '@feature-cart'] },
    async ({ inventoryPage }) => {
      // Arrange
      await inventoryPage.goto();
      // Act
      await inventoryPage.addToCart('Sauce Labs Backpack');
      await inventoryPage.addToCart('Sauce Labs Bike Light');
      await inventoryPage.addToCart('Sauce Labs Onesie');
      await expect(inventoryPage.header.cartBadge).toHaveText('3');
      await inventoryPage.removeFromCart('Sauce Labs Bike Light');
      // Assert
      await expect(inventoryPage.header.cartBadge).toHaveText('2');
    });
});
