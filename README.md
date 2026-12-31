# Playwright TypeScript Portfolio

Production-style **Playwright + TypeScript** test framework: multi-environment,
multi-user role-based auth with race-safe `storageState`, Page Object Model,
fixtures, API + network mocking, file upload, Axe accessibility, sharded
GitHub Actions (≤20 tests/shard), and a Claude Code agent pipeline
(spec → test cases → review → automation → PR → nightly triage).

**55 tests** · Smoke 12 · P1 21 · Regression 41 · API 8 · Accessibility 5 ·
Teams: alpha 18 / beta 16 / gamma 21. Every test title starts with its
test-case id from the CSV (`TC-001 standard user signs in…`).

## Systems under test

| Surface | Site | Why |
|---------|------|-----|
| E-commerce UI | [SauceDemo](https://www.saucedemo.com) | Multi-persona login, catalog, cart, checkout; `data-test` locators |
| Widgets/upload | [The Internet](https://the-internet.herokuapp.com) | File upload, checkboxes, dropdown, dynamic loading |
| API | [DummyJSON](https://dummyjson.com) | Real JWT login, protected routes, search, pagination |

Requirements were derived by navigating SauceDemo end to end first —
see `docs/app-overview-saucedemo.md`, then `docs/requirements.md` and `specs/*.md`.

## Quick start (Mac)

```bash
cd playwright-typescript-portfolio
npm install
npx playwright install chromium
cp .env.example .env    # then fill in SAUCE_PASSWORD / API_PASSWORD in .env
                        # (.env is gitignored; CI uses GitHub Secrets instead)
npm test                    # all 55, fully parallel
npm run report              # HTML report
```

## Secrets (no passwords in this repo)

Passwords are **never committed** — not in Env files, docs, or this README.
Env files hold usernames, roles, and test data only. Two secrets are needed:

| Secret | Used for | Where to get the value |
|--------|----------|------------------------|
| `SAUCE_PASSWORD` | SauceDemo UI login (all personas, all ENVs) | Shown on the SauceDemo login page |
| `API_PASSWORD` | DummyJSON API login | DummyJSON auth documentation |

- **Local:** copy `.env.example` to `.env` and fill in the two values.
  `.env` is gitignored; `playwright.config.ts` loads it automatically.
- **CI:** injected from GitHub Secrets into the test jobs only:

```bash
gh secret set SAUCE_PASSWORD   # paste the value when prompted
gh secret set API_PASSWORD
gh secret list                # names + dates only, values never shown
```

## Run by TEST_TYPE / team / feature / environment

```bash
npm run test:smoke          # post-deploy PROD gate set
npm run test:p1             # fast PR feedback set
npm run test:regression     # release gate set
npm run test:api            # TEST_TYPE=API
npm run test:accessibility  # @accessibility (Axe WCAG scans)
npm run test:team-alpha     # also team-beta, team-gamma

ENV=STAGING TEST_TYPE=P1 TEAM=beta npm test
ENV=PROD TEST_TYPE=Smoke npm test
FEATURE=checkout npm test
CROSS_BROWSER=1 npm test    # adds Firefox + WebKit projects
```

`ENV` is `QA | STAGING | PROD` and selects `config/env/Env_<ENV>.json`
(users, roles, and test data per environment). Tags on every test:
`@smoke @p1 @regression @api @accessibility @team-<team> @feature-<feature>`.

## Authentication design (the interesting part)

- Sign-in is a **helper** (`src/helpers/sign-in.helper.ts`), never in
  `playwright.config.ts`. Config stays declarative.
- Auth state files: `.auth/<username>_<ENV>.json`
  (e.g. `standard_user_QA.json`, `problem_user_QA.json`) — one per user/role/env, git-ignored.
- **Parallel-safe creation** (`src/helpers/auth.helper.ts`): workers race to
  create the file on a cold start, so creation uses double-checked locking —
  an atomic `mkdir` lock (one winner across processes), losers poll for the
  published file, the winner writes to a unique temp file, validates the
  JSON, then atomically `rename()`s it into place. No worker ever reads a
  half-written file or creates a duplicate. Stale locks (crashed owner) are
  taken over after 90s; files refresh after `AUTH_TTL_HOURS` (default 12).
- Multi-user flows use the `asUser(role)` fixture — independent contexts
  per role (TC-008 runs two roles simultaneously).
- API login is a fixture too: JWT fetched once per worker, shared by that
  worker's API tests (`src/api/DummyJsonApi.ts`).

## Architecture

```
config/env/Env_QA|STAGING|PROD.json   users + roles + test data per ENV (no secrets)
.env.example                          template for local secrets (.env is gitignored)
src/config/        env loader, TEST_TYPE/TEAM/FEATURE tag filter, proxy support
src/helpers/       sign-in, race-safe auth, mocking, accessibility (Axe)
src/pages/         Page objects + header component (assertions stay in tests)
src/fixtures/      test.extend: authenticatedPage, asUser, cleanPage, apiClient…
src/api/           DummyJSON client with JWT login
tests/             auth, inventory, cart, checkout, widgets, mocking, api, accessibility
test-cases/        standard CSV template + 55 cases (validator keeps CSV ↔ tags in sync)
specs/             per-feature specifications
docs/              app overview, requirements, best practices, Claude+MCP, agent pipeline
.claude/agents/    5 Claude Code subagents (see below)
scripts/           shard planner, CSV validator, failure triage
.github/workflows/ playwright.yml (sharded), nightly.yml (triage), prod-smoke.yml
```

Every test follows **Arrange / Act / Assert**, is independent, and runs in
parallel (`fullyParallel`). Best practices and the reasoning behind them:
`docs/best-practices.md`.

## CI: sharding, teams, gates

- `playwright.yml` — PRs run **P1**, pushes to main run **Regression**,
  manual runs pick ENV / TEST_TYPE / TEAM / FEATURE. A plan job counts the
  selected tests and builds a shard matrix at **max 20 tests per shard**
  (55 tests → 3 shards); blob reports merge into one HTML report, published to **GitHub Pages** at `reports/run-<n>/` and `reports/latest/` (artifact kept as backup) — e.g. https://kkolamala84.github.io/playwright-typescript-portfolio/reports/latest/ Enable Pages once: Settings → Pages → Deploy from a branch → `gh-pages` / root.
- `prod-smoke.yml` — post-deploy **PROD Smoke** gate.
- `nightly.yml` — nightly Regression; on failure, failures are categorised
  (flaky / test_data / env_issue / product_bug) and a triage issue is opened.

Test jobs run in Microsoft's Playwright Docker image
(`mcr.microsoft.com/playwright:v1.66.1-noble`, `--ipc=host`) with browsers
and system dependencies preinstalled — no per-shard browser download/apt
install. Keep the image tag in sync with the pinned `@playwright/test`
version in `package.json`. Plan/report jobs stay on plain Ubuntu (no browser needed).

Note: workflow checks are advisory until you mark them **required** in
branch protection — that is what turns them into a merge gate.

## Claude Code agents + Playwright MCP

Five subagents in `.claude/agents/` (details: `docs/agent-pipeline.md`,
`docs/claude-playwright-mcp.md`):

1. **test-case-generator** — reads the app overview + specs/requirements,
   writes cases to the standard CSV template with FEATURE, team,
   Is_Regression / Is_P1 / Is_Smoke.
2. **test-case-reviewer** — coverage/classification review against specs.
3. **test-specs-generator** — automates Regression/P1/Smoke/API cases
   (reuses page objects/helpers first, Playwright MCP for locator discovery),
   runs and fixes the tests.
4. **pr-generate** — opens the PR labelled `agent_generated` when green.
5. **triage-failures** — nightly failure categorisation + flaky-fix PRs.

Playwright MCP (`.mcp.json`, `--isolated`) is for exploration/authoring;
CI executes deterministic specs only.

**Running the agents:** they are Claude Code subagents, so they need
Claude Code with a paid Claude plan (Pro or above; the free plan excludes
Claude Code) or an Anthropic API key (pay-per-token). CI never needs them.
Install with `npm install -g @anthropic-ai/claude-code`, run `claude` in
this repo, and invoke by name, e.g. *"Use the test-case-reviewer agent to
review test-cases/test-cases.csv against the specs"* (read-only — the safe
first test).

If you use the API-key route instead of a subscription, add
`ANTHROPIC_API_KEY` to your local `.env` (template in `.env.example`;
`.env` is gitignored, never commit the key) and load it before starting
Claude Code:

```bash
set -a; source .env; set +a
claude
```

Note: when `ANTHROPIC_API_KEY` is set, Claude Code bills the API key even
if you also have a subscription — leave it unset to use your plan.

## Honest limitations

- Public demo sites: QA/STAGING/PROD files point at the same public
  instances (the framework pattern is what transfers; swap URLs/secrets per env).
- SauceDemo personas are demo accounts, not real RBAC.
- DummyJSON writes are simulated, not persisted.
- Passwords come from GitHub Secrets in CI / a gitignored local `.env` file;
  nothing secret is committed, even though these are public demo accounts.
- Observed but not yet covered: Dynamic Catalog (Lazy Load/Spinner/Slider),
  Reset App State, footer/social links — listed in the app overview as
  future test cases.
