import { test, expect } from '../../src/fixtures/test.fixture';
import { mockJson, mockDelayedJson } from '../../src/helpers/mock.helper';

/** Team Gamma · Feature: mocking · TC-040..TC-042 */
test.describe('API mocking (page.route)', () => {
  test('TC-040 mocked product API returns the stubbed payload',
    { tag: ['@p1', '@regression', '@team-gamma', '@feature-mocking'] },
    async ({ cleanPage, envConfig }) => {
      // Arrange
      await mockJson(cleanPage, '**/products/999', {
        id: 999,
        title: 'Mocked Portfolio Product',
        price: 42,
      });
      await cleanPage.goto('/');
      // Act
      const body = await cleanPage.evaluate(async (apiBase) => {
        const res = await fetch(`${apiBase}/products/999`);
        return res.json();
      }, envConfig.apiBaseURL);
      // Assert
      expect(body).toEqual({ id: 999, title: 'Mocked Portfolio Product', price: 42 });
    });

  test('TC-041 mocked 500 response is surfaced to the caller',
    { tag: ['@team-gamma', '@feature-mocking'] },
    async ({ cleanPage, envConfig }) => {
      // Arrange
      await mockJson(cleanPage, '**/products/500', { message: 'boom' }, 500);
      await cleanPage.goto('/');
      // Act
      const result = await cleanPage.evaluate(async (apiBase) => {
        const res = await fetch(`${apiBase}/products/500`);
        return { status: res.status, body: await res.json() };
      }, envConfig.apiBaseURL);
      // Assert
      expect(result.status).toBe(500);
      expect(result.body.message).toBe('boom');
    });

  test('TC-042 delayed mocked response is awaited via waitForResponse',
    { tag: ['@regression', '@team-gamma', '@feature-mocking'] },
    async ({ cleanPage, envConfig }) => {
      // Arrange
      await mockDelayedJson(cleanPage, '**/products/slow', { id: 'slow', ok: true }, 600);
      await cleanPage.goto('/');
      // Act: start listening BEFORE triggering the request — the
      // race-free pattern for asserting on network responses.
      const responsePromise = cleanPage.waitForResponse('**/products/slow');
      const bodyPromise = cleanPage.evaluate(async (apiBase) => {
        const res = await fetch(`${apiBase}/products/slow`);
        return res.json();
      }, envConfig.apiBaseURL);
      const [response, body] = await Promise.all([responsePromise, bodyPromise]);
      // Assert
      expect(response.status()).toBe(200);
      expect(body).toEqual({ id: 'slow', ok: true });
    });
});
