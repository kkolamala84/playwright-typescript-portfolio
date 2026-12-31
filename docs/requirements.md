# Requirements — Playwright TypeScript Portfolio

Sample product under test: a demo e-commerce store (SauceDemo), classic web
widgets (The Internet), and a product API (DummyJSON).

**How these requirements were produced:** the application was navigated end
to end first — every page, menu, persona, and error state — and the
observed overview was recorded in `docs/app-overview-saucedemo.md`.
Requirements below are derived from that overview, not assumed. The agent
pipeline repeats this order: explore (Playwright MCP) → overview →
requirements/specs → test cases → review → automation.

## 1. Features

| # | Feature | Tag | Team | Surface |
|---|---------|-----|------|---------|
| F1 | Authentication (sign in/out, locked user, deep-link guard, multi-user) | `@feature-login` | alpha | SauceDemo |
| F2 | Product catalog (list, sort, details) | `@feature-inventory` | alpha | SauceDemo |
| F3 | Cart (add/remove, badge, persistence) | `@feature-cart` | beta | SauceDemo |
| F4 | Checkout (info validation, totals, completion) | `@feature-checkout` | beta | SauceDemo |
| F5 | File upload | `@feature-upload` | gamma | The Internet |
| F6 | Web widgets (checkbox, dropdown, dynamic load, add/remove) | `@feature-widgets` | gamma | The Internet |
| F7 | API mocking (stub, error, delay) | `@feature-mocking` | gamma | page.route |
| F8 | Product API (JWT auth, products, search, pagination) | `@feature-api` | gamma | DummyJSON |
| F9 | Accessibility (Axe WCAG scans of key pages) | `@feature-accessibility` | gamma | SauceDemo |

## 2. Functional requirements

- **FR-AUTH-1** Valid credentials sign in and land on Products.
- **FR-AUTH-2** Locked-out users see a specific locked error, not a generic one.
- **FR-AUTH-3** Wrong/empty credentials are rejected with field-level errors.
- **FR-AUTH-4** Protected pages require a session; deep links redirect to login.
- **FR-AUTH-5** Multiple users/roles can hold independent sessions concurrently.
- **FR-CAT-1** Catalog lists all products with name and price from environment data.
- **FR-CAT-2** Sorting by name (A→Z, Z→A) and price (low→high, high→low) is correct.
- **FR-CAT-3** Product details show name, price, description; back navigation works.
- **FR-CART-1** Add/remove updates the cart badge immediately.
- **FR-CART-2** Cart contents survive reload within the same session.
- **FR-CHK-1** Checkout requires first name, last name, postal code (validated in order).
- **FR-CHK-2** Overview subtotal + tax = total.
- **FR-CHK-3** Finishing an order shows confirmation and empties the cart.
- **FR-UPL-1** Uploading a file displays the uploaded file name.
- **FR-WID-1** Widgets behave per their contracts; async rendering is awaited, not slept on.
- **FR-MOCK-1** The client surfaces stubbed success, stubbed 500, and delayed responses correctly.
- **FR-API-1** Login returns access + refresh tokens; protected routes require Bearer auth.
- **FR-A11Y-1** Login, inventory, cart, checkout and product pages have no critical/serious Axe violations (WCAG 2.0/2.1 A+AA).
- **FR-API-2** Product read/search/create/pagination honour status codes and payload shape.

## 3. Role-based access

| Role | User (QA) | Can | Cannot |
|------|-----------|-----|--------|
| customer | `standard_user` | Browse, cart, checkout, log out | — |
| locked-customer | `locked_out_user` | Reach login | Sign in (locked error) |
| customer (persona variants) | `problem_user`, `visual_user`, `error_user`, `performance_glitch_user` | Sign in, browse | Behave identically (known persona quirks) |
| api-admin | `emilys` (DummyJSON) | JWT login, `/auth/me`, product APIs | Call protected routes without a token |
| unauthenticated | — | Login page, public widgets | Inventory deep link, `/auth/me` |

Honest limit: SauceDemo personas are demo accounts, not a real RBAC system.
The framework pattern (one `user_<ENV>.json` per user/role, `asUser(role)`
fixture) is what transfers to a real product.

## 4. Non-functional requirements

- **Performance:** P1 suite gives fast feedback on PRs; full regression is
  sharded at ≤20 tests/shard in GitHub Actions; auth state is created once
  per user/env, never per test.
- **Parallelism:** `fullyParallel`, every test independent (own browser
  context), no shared mutable server state, no test-order dependence.
- **Reliability:** web-first assertions only; no `waitForTimeout`; retries in
  CI (2) with trace on first retry; flaky tests are triaged, not silently retried forever.
- **Environments:** `ENV=QA|STAGING|PROD` selects `config/env/Env_<ENV>.json`
  (users + test data). Smoke is the post-deploy PROD gate; P1 is the PR gate;
  Regression gates release/nightly.
- **Security:** auth files under `.auth/` are git-ignored; passwords are
  overridable via `SAUCE_PASSWORD` / `API_PASSWORD` secrets; public-demo
  credentials in Env files are the documented exception.
- **Observability:** HTML report (merged across shards), JSON + JUnit results,
  screenshot/video/trace on failure, nightly triage issue on failure.

## 5. Test-type policy

| TEST_TYPE | Meaning | When it runs |
|-----------|---------|--------------|
| Smoke | Critical paths alive | Post-deploy to PROD |
| P1 | Fast, high-value feedback | Every PR |
| Regression | Release gate (`Is_Regression=Yes`) | Push to main, nightly |
| API | Authenticated API contract | On demand / with regression |
| Accessibility | Axe WCAG scans (`@accessibility`) | With regression / on demand |
| Functional (untagged) | Lower-value coverage | Full local runs |

A test can be Smoke + P1 + Regression at once; tags compose, filters AND together.
