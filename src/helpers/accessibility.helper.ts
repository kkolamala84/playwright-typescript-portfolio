import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, type TestInfo } from '@playwright/test';

/**
 * Axe accessibility scanning (WCAG 2.0 + 2.1, levels A and AA).
 *
 * Policy: fail on `critical` and `serious` violations. `moderate`/`minor`
 * findings are attached to the report for review instead of failing the
 * gate — that keeps the signal actionable on third-party demo sites whose
 * markup we do not control, while still gating real barriers.
 * Known third-party issues can be excluded per-test via `exclude` /
 * `disableRules`, each with a comment naming the owner and expiry.
 */
export interface A11yOptions {
  exclude?: string[];
  disableRules?: string[];
  include?: string;
}

export async function scanAccessibility(page: Page, options: A11yOptions = {}) {
  let builder = new AxeBuilder({ page }).withTags([
    'wcag2a',
    'wcag2aa',
    'wcag21a',
    'wcag21aa',
  ]);
  if (options.include) builder = builder.include(options.include);
  for (const selector of options.exclude ?? []) builder = builder.exclude(selector);
  if (options.disableRules?.length) builder = builder.disableRules(options.disableRules);
  return builder.analyze();
}

export async function expectNoSeriousA11yViolations(
  page: Page,
  testInfo: TestInfo,
  options: A11yOptions = {},
): Promise<void> {
  const results = await scanAccessibility(page, options);

  await testInfo.attach('axe-results.json', {
    body: JSON.stringify(
      {
        url: results.url,
        violations: results.violations.map((v) => ({
          id: v.id,
          impact: v.impact,
          help: v.help,
          helpUrl: v.helpUrl,
          nodes: v.nodes.map((n) => n.target),
        })),
        passes: results.passes.length,
      },
      null,
      2,
    ),
    contentType: 'application/json',
  });

  const blocking = results.violations.filter(
    (v) => v.impact === 'critical' || v.impact === 'serious',
  );
  expect(
    blocking,
    blocking
      .map((v) => `[${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} node(s)) ${v.helpUrl}`)
      .join('\n'),
  ).toEqual([]);
}
