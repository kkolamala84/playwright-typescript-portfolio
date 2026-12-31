import { defineConfig, devices } from '@playwright/test';
import { loadEnvConfig, proxyFromEnv } from './src/config/env';
import { grepFromEnv } from './src/config/test-filter';

/**
 * Declarative config only. Sign-in is NOT here — see
 * src/helpers/sign-in.helper.ts + src/helpers/auth.helper.ts.
 * ENV (QA|STAGING|PROD) selects config/env/Env_<ENV>.json.
 * TEST_TYPE (Smoke|P1|Regression|API|All), TEAM (alpha|beta|gamma|all)
 * and FEATURE filter by tag; see src/config/test-filter.ts.
 */
const env = loadEnvConfig();
const isCI = !!process.env.CI;

// Optional: point at a system Chromium where downloading browsers is not
// allowed (locked-down CI images). Unset = Playwright's bundled Chromium.
const chromiumExecutable = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;

const projects = [
  {
    name: 'chromium',
    use: {
      ...devices['Desktop Chrome'],
      baseURL: env.baseURL,
      ...(chromiumExecutable ? { launchOptions: { executablePath: chromiumExecutable } } : {}),
    },
  },
  // Cross-browser is opt-in so the default 50-test run stays 50 tests
  // (and the 20-per-shard maths stays honest). CROSS_BROWSER=1 npm test
  ...(process.env.CROSS_BROWSER
    ? [
        { name: 'firefox', use: { ...devices['Desktop Firefox'], baseURL: env.baseURL } },
        { name: 'webkit', use: { ...devices['Desktop Safari'], baseURL: env.baseURL } },
      ]
    : []),
];

export default defineConfig({
  testDir: './tests',
  grep: grepFromEnv(),
  fullyParallel: true, // every test is independent; no serial files
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  workers: process.env.WORKERS ? Number(process.env.WORKERS) : isCI ? 4 : undefined,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: isCI
    ? [
        ['list'],
        ['blob'], // mergeable across shards -> one HTML report in CI
        ['json', { outputFile: 'test-results/results.json' }],
        ['junit', { outputFile: 'test-results/junit.xml' }],
      ]
    : [['list'], ['html', { open: 'never' }], ['json', { outputFile: 'test-results/results.json' }]],
  use: {
    baseURL: env.baseURL,
    proxy: proxyFromEnv(),
    testIdAttribute: 'data-test', // SauceDemo exposes data-test attributes
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },
  projects,
});
