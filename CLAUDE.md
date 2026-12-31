# Project conventions for Claude Code

Playwright + TypeScript portfolio. Read `docs/requirements.md` and
`docs/agent-pipeline.md` before generating anything.

## Hard rules
- Sign-in lives in `src/helpers/sign-in.helper.ts`; never add auth logic to `playwright.config.ts`.
- Auth state: `.auth/<username>_<ENV>.json`, created only via `ensureAuthState()` (race-safe lock + atomic rename). Never commit `.auth/`.
- ENV is `QA|STAGING|PROD`; users/test data come from `config/env/Env_<ENV>.json`, never hard-coded in specs.
- Page Object Model: locators + actions in `src/pages/`, assertions in tests. Check for an existing page object/helper before creating a new one.
- Every test: Arrange / Act / Assert comments, independent, parallel-safe, tagged `@team-*`, `@feature-*`, plus `@smoke`/`@p1`/`@regression`/`@api` as applicable.
- No `waitForTimeout`, no `networkidle` as a correctness wait. Use web-first assertions and `waitForResponse` registered before the action.
- Locators: `getByRole`/`getByLabel`/`getByTestId` (data-test) before CSS.
- After generating specs: `npm run typecheck`, run the new tests, fix failures, then `npm run validate:test-cases`.
- Keep `test-cases/test-cases.csv` in sync with spec tags (the validator enforces it).
- Playwright MCP (`.mcp.json`) is for exploring pages and discovering locators while authoring. CI runs deterministic specs only — never MCP-driven browsing.
