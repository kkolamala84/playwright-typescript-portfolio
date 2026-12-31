import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';
import { HeaderComponent } from './HeaderComponent';

export type SortOption = 'az' | 'za' | 'lohi' | 'hilo';

const slug = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export class InventoryPage extends BasePage {
  readonly header: HeaderComponent;
  readonly title: Locator;
  readonly items: Locator;
  readonly itemNames: Locator;
  readonly itemPrices: Locator;
  readonly sortSelect: Locator;

  constructor(page: Page) {
    super(page);
    this.header = new HeaderComponent(page);
    this.title = page.getByTestId('title');
    this.items = page.getByTestId('inventory-item');
    this.itemNames = page.getByTestId('inventory-item-name');
    this.itemPrices = page.getByTestId('inventory-item-price');
    this.sortSelect = page.getByTestId('product-sort-container');
  }

  async goto(): Promise<void> {
    await this.gotoPath('/inventory.html');
  }

  async productNames(): Promise<string[]> {
    return this.itemNames.allTextContents();
  }

  async productPrices(): Promise<number[]> {
    const texts = await this.itemPrices.allTextContents();
    return texts.map((t) => Number(t.replace('$', '')));
  }

  async sortBy(option: SortOption): Promise<void> {
    await this.sortSelect.selectOption(option);
  }

  async addToCart(productName: string): Promise<void> {
    await this.page.getByTestId(`add-to-cart-${slug(productName)}`).click();
  }

  async removeFromCart(productName: string): Promise<void> {
    await this.page.getByTestId(`remove-${slug(productName)}`).click();
  }

  async openProduct(productName: string): Promise<void> {
    // Click the title LINK (data-test="item-<id>-title-link"), not the name
    // text inside it: clicking the inner div does not reliably navigate on
    // the live site, which left tests on the inventory page facing 6
    // matching inventory-item-name elements (TC-015 / TC-055).
    await this.page
      .getByTestId(/item-\d+-title-link/)
      .filter({ hasText: productName })
      .click();
    await expect(this.page).toHaveURL(/inventory-item\.html/);
  }
}
