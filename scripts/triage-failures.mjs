#!/usr/bin/env node
/**
 * Deterministic failure triage for nightly runs (the triage_failures
 * Claude agent reviews this output and proposes fixes for flaky tests).
 *
 * Categories:
 *   flaky       failed, then passed on retry
 *   env_issue   timeouts / network / 5xx / DNS — environment, not product
 *   test_data   assertion on data that no longer matches the environment
 *   product_bug everything else — a human decides
 *
 * Usage: node scripts/triage-failures.mjs [results.json] [out.md]
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const input = process.argv[2] ?? 'test-results/results.json';
const output = process.argv[3] ?? 'triage-report.md';

if (!existsSync(input)) {
  console.error(`No results file at ${input}`);
  process.exit(1);
}
const report = JSON.parse(readFileSync(input, 'utf8'));

const failures = [];
const walk = (suite, trail = []) => {
  for (const spec of suite.specs ?? []) {
    for (const test of spec.tests ?? []) {
      const results = test.results ?? [];
      const last = results[results.length - 1];
      if (!last || last.status === 'passed' || last.status === 'skipped') continue;
      const passedOnRetry = results.some((r) => r.status === 'passed');
      const error = (last.error?.message ?? '').replace(/\u001b\[[0-9;]*m/g, '');
      let category = 'product_bug';
      if (passedOnRetry || test.status === 'flaky') category = 'flaky';
      else if (/timeout|net::|ECONN|ENOTFOUND|502|503|504|Target page.*closed/i.test(error)) category = 'env_issue';
      else if (/toHaveText|toContainText|toEqual|toBe\(|expected.*received/i.test(error)) category = 'test_data';
      failures.push({
        title: [...trail, spec.title].join(' › '),
        category,
        error: error.split('\n').slice(0, 4).join('\n'),
      });
    }
  }
  for (const child of suite.suites ?? []) walk(child, [...trail, suite.title].filter(Boolean));
};
for (const suite of report.suites ?? []) walk(suite);

const byCategory = {};
for (const f of failures) (byCategory[f.category] ??= []).push(f);

const lines = [
  '# Nightly failure triage',
  '',
  failures.length === 0 ? 'All tests passed. Nothing to triage.' : `${failures.length} failing test(s).`,
  '',
];
for (const [category, items] of Object.entries(byCategory)) {
  lines.push(`## ${category} (${items.length})`, '');
  for (const item of items) {
    lines.push(`- **${item.title}**`, '  ```', ...item.error.split('\n').map((l) => `  ${l}`), '  ```');
  }
  lines.push('');
}
lines.push(
  'Next step: the `triage_failures` agent reviews this file, confirms each',
  'category against the trace, and proposes a fix PR for `flaky` items.',
);

writeFileSync(output, lines.join('\n') + '\n');
console.log(`Wrote ${output}: ${failures.length} failure(s) ` +
  Object.entries(byCategory).map(([k, v]) => `${k}=${v.length}`).join(' '));
