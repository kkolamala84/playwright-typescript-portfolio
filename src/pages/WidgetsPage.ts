import * as path from 'node:path';
import type { Locator, Page } from '@playwright/test';
import { loadEnvConfig } from '../config/env';

/** The Internet (the-internet.herokuapp.com) — upload + classic widgets. */
export class WidgetsPage {
  constructor(private readonly page: Page) {}

  private url(pathname: string): string {
    return `${loadEnvConfig().widgetsBaseURL}${pathname}`;
  }

  async gotoUpload(): Promise<void> {
    await this.page.goto(this.url('/upload'), { waitUntil: 'domcontentloaded' });
  }

  /** setInputFiles is the reliable upload path — no OS file dialog needed. */
  async uploadFile(relativePath: string): Promise<void> {
    const absolute = path.resolve(__dirname, '..', '..', relativePath);
    await this.page.locator('#file-upload').setInputFiles(absolute);
    await this.page.locator('#file-submit').click();
  }

  uploadedFileName(): Locator {
    return this.page.locator('#uploaded-files');
  }

  async gotoCheckboxes(): Promise<void> {
    await this.page.goto(this.url('/checkboxes'), { waitUntil: 'domcontentloaded' });
  }

  checkbox(index: number): Locator {
    return this.page.locator('#checkboxes input[type="checkbox"]').nth(index);
  }

  async gotoDropdown(): Promise<void> {
    await this.page.goto(this.url('/dropdown'), { waitUntil: 'domcontentloaded' });
  }

  dropdown(): Locator {
    return this.page.locator('#dropdown');
  }

  async gotoDynamicLoading(): Promise<void> {
    await this.page.goto(this.url('/dynamic_loading/2'), { waitUntil: 'domcontentloaded' });
  }

  async startDynamicLoading(): Promise<Locator> {
    await this.page.getByRole('button', { name: 'Start' }).click();
    return this.page.locator('#finish h4');
  }

  async gotoAddRemove(): Promise<void> {
    await this.page.goto(this.url('/add_remove_elements/'), { waitUntil: 'domcontentloaded' });
  }

  async addElement(): Promise<void> {
    await this.page.getByRole('button', { name: 'Add Element' }).click();
  }

  deleteButtons(): Locator {
    return this.page.getByRole('button', { name: 'Delete' });
  }
}
