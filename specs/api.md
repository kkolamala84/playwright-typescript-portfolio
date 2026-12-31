# Spec: Product API (@feature-api, TEST_TYPE=API)
- POST /auth/login returns access + refresh tokens; wrong password is 400. (FR-API-1)
- GET /auth/me requires Bearer token (401 without). (FR-API-1)
- GET /products/:id, /products/search, POST /products/add (201), limit/skip pagination. (FR-API-2)
- DummyJSON writes are simulated, not persisted — tests must not depend on created data.
