# Playwright best practices applied in this repo

Researched from Playwright's current guidance and applied deliberately —
each row names where it lives in the code.

| Practice | How it's done here |
|----------|--------------------|
| User-facing locators | `getByRole`/`getByLabel`/`getByTestId` (`data-test` configured in config); CSS only for The Internet pages that lack test ids |
| Auto-waiting, no sleeps | Web-first assertions (`expect(locator).toHaveText(...)`) are the wait; zero `waitForTimeout` in specs |
| Page-load strategy | `goto(..., { waitUntil: 'domcontentloaded' })` + assert the thing the test needs. `networkidle` is avoided: analytics/long-polling can keep pages busy forever |
| API-response waiting | `waitForResponse` registered **before** the triggering action (TC-042) — the race-free pattern |
| Test isolation | Fresh browser context per test via fixtures; cart/session state never shared; `fullyParallel: true` |
| Fixtures over hooks | `src/fixtures/test.fixture.ts` injects page objects, users, API clients; teardown is automatic |
| Page Object Model | Locators + actions in `src/pages/`, assertions in tests; header is a component object |
| Auth reuse | `storageState` per user/env, created once by a race-safe helper (lock + atomic rename), not per test and not in config |
| Multi-user | `asUser(role)` fixture; independent contexts per role (TC-008) |
| API testing | `request` contexts, JWT login fixture cached per worker, no browser for API tests |
| Network mocking | `page.route` helpers for stub/error/delay; block static assets when irrelevant |
| File upload | `setInputFiles` — no OS dialog automation |
| Accessibility | `@axe-core/playwright` WCAG 2.0/2.1 A+AA scans, `@accessibility` tag, violations attached to the report |
| Tags & filtering | `@smoke @p1 @regression @api @accessibility @team-* @feature-*`; `TEST_TYPE`/`TEAM`/`FEATURE` env filters |
| Sharding | CI plan job counts selected tests, shards at ≤20/shard, blob reports merged into one HTML report |
| Retries & artifacts | CI retries=2, trace on first retry, screenshot/video on failure, JSON+JUnit for tooling |
| Determinism | Env test data in `Env_<ENV>.json`; unique contexts; no order dependence; retries never hide flakes (triage agent) |
| Type safety | Strict TypeScript, `npm run typecheck` in CI before tests |

## Deliberately not done

- **Visual snapshots** — pixel baselines differ across OS/renderers; add
  with a pinned CI image if the team wants them.
- **Cross-browser by default** — opt-in via `CROSS_BROWSER=1` so the
  default run (and shard maths) stays honest.
- **MCP-driven CI** — agents explore/author; CI executes deterministic specs.
