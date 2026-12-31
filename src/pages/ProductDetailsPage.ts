import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class ProductDetailsPage extends BasePage {
  readonly name: Locator;
  readonly price: Locator;
  readonly description: Locator;
  readonly backButton: Locator;
  readonly addToCartButton: Locator;

  constructor(page: Page) {
    super(page);
    // Scoped to the details container: the same data-test ids exist on
    // every inventory card, so unscoped locators are ambiguous if a test
    // ever asserts before navigation completes.
    const details = page.locator('.inventory_details_desc_container');
    this.name = details.getByTestId('inventory-item-name');
    this.price = details.getByTestId('inventory-item-price');
    this.description = details.getByTestId('inventory-item-desc');
    this.backButton = page.getByTestId('back-to-products');
    this.addToCartButton = page.getByTestId('add-to-cart');
  }

  async backToProducts(): Promise<void> {
    await this.backButton.click();
  }
}
