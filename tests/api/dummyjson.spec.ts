import { test, expect } from '../../src/fixtures/test.fixture';
import { apiUserByKey } from '../../src/config/env';

/** Team Gamma · Feature: api · TEST_TYPE=API · TC-043..TC-050 */
test.describe('DummyJSON API', () => {
  test('TC-043 API login returns access and refresh tokens',
    { tag: ['@smoke', '@p1', '@regression', '@api', '@team-gamma', '@feature-api'] },
    async ({ anonymousApiClient, envConfig }) => {
      // Arrange
      const user = apiUserByKey(envConfig);
      // Act
      const res = await anonymousApiClient.post('/auth/login', {
        username: user.username,
        password: user.password,
        expiresInMins: 30,
      });
      // Assert
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.accessToken).toBeTruthy();
      expect(body.refreshToken).toBeTruthy();
      expect(body.username).toBe(user.username);
    });

  test('TC-044 authenticated /auth/me returns the current user',
    { tag: ['@p1', '@regression', '@api', '@team-gamma', '@feature-api'] },
    async ({ apiClient, envConfig }) => {
      // Arrange: apiClient fixture already logged in
      // Act
      const res = await apiClient.get('/auth/me');
      // Assert
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.username).toBe(apiUserByKey(envConfig).username);
      expect(body.email).toContain('@');
    });

  test('TC-045 /auth/me without a token is unauthorized',
    { tag: ['@regression', '@api', '@team-gamma', '@feature-api'] },
    async ({ anonymousApiClient }) => {
      // Arrange / Act
      const res = await anonymousApiClient.get('/auth/me');
      // Assert
      expect(res.status()).toBe(401);
    });

  test('TC-046 API login with a wrong password is rejected',
    { tag: ['@api', '@team-gamma', '@feature-api'] },
    async ({ anonymousApiClient, envConfig }) => {
      // Arrange
      const user = apiUserByKey(envConfig);
      // Act
      const res = await anonymousApiClient.post('/auth/login', {
        username: user.username,
        password: 'wrong-password',
      });
      // Assert
      expect(res.status()).toBe(400);
    });

  test('TC-047 get product by id returns the product',
    { tag: ['@smoke', '@regression', '@api', '@team-gamma', '@feature-api'] },
    async ({ apiClient }) => {
      // Arrange / Act
      const res = await apiClient.get('/products/1');
      // Assert
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.id).toBe(1);
      expect(typeof body.title).toBe('string');
      expect(typeof body.price).toBe('number');
    });

  test('TC-048 product search returns matching products',
    { tag: ['@api', '@team-gamma', '@feature-api'] },
    async ({ apiClient, envConfig }) => {
      // Arrange
      const term = envConfig.testData.apiSearchTerm;
      // Act
      const res = await apiClient.get(`/products/search?q=${encodeURIComponent(term)}`);
      // Assert
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.total).toBeGreaterThan(0);
      expect(Array.isArray(body.products)).toBe(true);
    });

  test('TC-049 creating a product returns 201 with an id',
    { tag: ['@regression', '@api', '@team-gamma', '@feature-api'] },
    async ({ apiClient }) => {
      // Arrange: DummyJSON simulates writes; nothing is persisted.
      // Act
      const res = await apiClient.post('/products/add', {
        title: 'Portfolio Test Product',
        price: 19.99,
      });
      // Assert
      expect(res.status()).toBe(201);
      const body = await res.json();
      expect(body.id).toBeTruthy();
      expect(body.title).toBe('Portfolio Test Product');
    });

  test('TC-050 product pagination honours limit and skip',
    { tag: ['@p1', '@regression', '@api', '@team-gamma', '@feature-api'] },
    async ({ apiClient }) => {
      // Arrange / Act
      const page1 = await (await apiClient.get('/products?limit=5&skip=0')).json();
      const page2 = await (await apiClient.get('/products?limit=5&skip=5')).json();
      // Assert
      expect(page1.products).toHaveLength(5);
      expect(page2.products).toHaveLength(5);
      expect(page1.products[0].id).not.toBe(page2.products[0].id);
      expect(page1.total).toBeGreaterThan(10);
    });
});
