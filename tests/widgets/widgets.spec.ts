import { test, expect } from '../../src/fixtures/test.fixture';

/** Team Gamma · Features: upload, widgets · TC-035..TC-039 */
test.describe('Upload and widgets (The Internet)', () => {
  test('TC-035 file upload shows the uploaded file name',
    { tag: ['@smoke', '@p1', '@regression', '@team-gamma', '@feature-upload'] },
    async ({ widgetsPage, envConfig }) => {
      // Arrange
      await widgetsPage.gotoUpload();
      // Act
      await widgetsPage.uploadFile(envConfig.testData.uploadFile);
      // Assert
      await expect(widgetsPage.uploadedFileName()).toHaveText('upload-sample.txt');
    });

  test('TC-036 checkboxes toggle independently',
    { tag: ['@team-gamma', '@feature-widgets'] },
    async ({ widgetsPage }) => {
      // Arrange
      await widgetsPage.gotoCheckboxes();
      const first = widgetsPage.checkbox(0);
      const second = widgetsPage.checkbox(1);
      await expect(first).not.toBeChecked();
      await expect(second).toBeChecked();
      // Act
      await first.check();
      await second.uncheck();
      // Assert
      await expect(first).toBeChecked();
      await expect(second).not.toBeChecked();
    });

  test('TC-037 dropdown selects an option by value',
    { tag: ['@team-gamma', '@feature-widgets'] },
    async ({ widgetsPage }) => {
      // Arrange
      await widgetsPage.gotoDropdown();
      // Act
      await widgetsPage.dropdown().selectOption('2');
      // Assert
      await expect(widgetsPage.dropdown()).toHaveValue('2');
    });

  test('TC-038 dynamic loading waits for the rendered result',
    { tag: ['@p1', '@regression', '@team-gamma', '@feature-widgets'] },
    async ({ widgetsPage }) => {
      // Arrange
      await widgetsPage.gotoDynamicLoading();
      // Act
      const result = await widgetsPage.startDynamicLoading();
      // Assert: web-first assertion retries until the element appears —
      // this is the correct replacement for a fixed sleep.
      await expect(result).toHaveText('Hello World!', { timeout: 15_000 });
    });

  test('TC-039 add and remove elements',
    { tag: ['@team-gamma', '@feature-widgets'] },
    async ({ widgetsPage }) => {
      // Arrange
      await widgetsPage.gotoAddRemove();
      // Act
      await widgetsPage.addElement();
      await widgetsPage.addElement();
      await expect(widgetsPage.deleteButtons()).toHaveCount(2);
      await widgetsPage.deleteButtons().first().click();
      // Assert
      await expect(widgetsPage.deleteButtons()).toHaveCount(1);
    });
});
