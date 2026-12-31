import { test, expect } from '../../src/fixtures/test.fixture';

/** Team Alpha · Feature: inventory · TC-009..TC-018 */
test.describe('Inventory', () => {
  test('TC-009 inventory lists six products',
    { tag: ['@smoke', '@p1', '@regression', '@team-alpha', '@feature-inventory'] },
    async ({ inventoryPage }) => {
      // Arrange / Act
      await inventoryPage.goto();
      // Assert
      await expect(inventoryPage.items).toHaveCount(6);
    });

  test('TC-010 product names and prices match environment test data',
    { tag: ['@team-alpha', '@feature-inventory'] },
    async ({ inventoryPage, envConfig }) => {
      // Arrange
      await inventoryPage.goto();
      // Act
      const names = await inventoryPage.productNames();
      const prices = await inventoryPage.productPrices();
      // Assert
      expect(names.sort()).toEqual(envConfig.testData.products.map((p) => p.name).sort());
      expect(prices.sort((a, b) => a - b)).toEqual(
        envConfig.testData.products.map((p) => p.price).sort((a, b) => a - b),
      );
    });

  test('TC-011 sort by name A to Z',
    { tag: ['@p1', '@regression', '@team-alpha', '@feature-inventory'] },
    async ({ inventoryPage }) => {
      // Arrange
      await inventoryPage.goto();
      // Act
      await inventoryPage.sortBy('az');
      // Assert
      const names = await inventoryPage.productNames();
      expect(names).toEqual([...names].sort());
    });

  test('TC-012 sort by name Z to A',
    { tag: ['@regression', '@team-alpha', '@feature-inventory'] },
    async ({ inventoryPage }) => {
      // Arrange
      await inventoryPage.goto();
      // Act
      await inventoryPage.sortBy('za');
      // Assert
      const names = await inventoryPage.productNames();
      expect(names).toEqual([...names].sort().reverse());
    });

  test('TC-013 sort by price low to high',
    { tag: ['@p1', '@regression', '@team-alpha', '@feature-inventory'] },
    async ({ inventoryPage }) => {
      // Arrange
      await inventoryPage.goto();
      // Act
      await inventoryPage.sortBy('lohi');
      // Assert
      const prices = await inventoryPage.productPrices();
      expect(prices).toEqual([...prices].sort((a, b) => a - b));
    });

  test('TC-014 sort by price high to low',
    { tag: ['@team-alpha', '@feature-inventory'] },
    async ({ inventoryPage }) => {
      // Arrange
      await inventoryPage.goto();
      // Act
      await inventoryPage.sortBy('hilo');
      // Assert
      const prices = await inventoryPage.productPrices();
      expect(prices).toEqual([...prices].sort((a, b) => b - a));
    });

  test('TC-015 opening a product shows its details',
    { tag: ['@smoke', '@regression', '@team-alpha', '@feature-inventory'] },
    async ({ inventoryPage, productDetailsPage, authenticatedPage }) => {
      // Arrange
      await inventoryPage.goto();
      // Act
      await inventoryPage.openProduct('Sauce Labs Backpack');
      // Assert
      await expect(authenticatedPage).toHaveURL(/inventory-item\.html/);
      await expect(productDetailsPage.name).toHaveText('Sauce Labs Backpack');
      await expect(productDetailsPage.price).toHaveText('$29.99');
      await expect(productDetailsPage.description).not.toBeEmpty();
    });

  test('TC-016 back to products returns to inventory',
    { tag: ['@regression', '@team-alpha', '@feature-inventory'] },
    async ({ inventoryPage, productDetailsPage, authenticatedPage }) => {
      // Arrange
      await inventoryPage.goto();
      await inventoryPage.openProduct('Sauce Labs Bike Light');
      // Act
      await productDetailsPage.backToProducts();
      // Assert
      await expect(authenticatedPage).toHaveURL(/inventory\.html/);
      await expect(inventoryPage.items).toHaveCount(6);
    });

  test('TC-017 adding to cart increments the badge',
    { tag: ['@smoke', '@p1', '@regression', '@team-alpha', '@feature-inventory'] },
    async ({ inventoryPage }) => {
      // Arrange
      await inventoryPage.goto();
      await expect(inventoryPage.header.cartBadge).toHaveCount(0);
      // Act
      await inventoryPage.addToCart('Sauce Labs Backpack');
      // Assert
      await expect(inventoryPage.header.cartBadge).toHaveText('1');
    });

  test('TC-018 removing from inventory clears the badge',
    { tag: ['@regression', '@team-alpha', '@feature-inventory'] },
    async ({ inventoryPage }) => {
      // Arrange
      await inventoryPage.goto();
      await inventoryPage.addToCart('Sauce Labs Onesie');
      await expect(inventoryPage.header.cartBadge).toHaveText('1');
      // Act
      await inventoryPage.removeFromCart('Sauce Labs Onesie');
      // Assert
      await expect(inventoryPage.header.cartBadge).toHaveCount(0);
    });
});
