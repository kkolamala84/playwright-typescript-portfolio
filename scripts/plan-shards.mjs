#!/usr/bin/env node
/**
 * Counts the tests selected by ENV/TEST_TYPE/TEAM/FEATURE and plans
 * GitHub Actions shards of at most TESTS_PER_SHARD (default 20) tests.
 *
 * Playwright's --shard=i/N splits the selected tests as evenly as it can,
 * so with N = ceil(total / 20) every shard holds <= 20 tests
 * (50 tests -> 3 shards of ~17/17/16).
 *
 * Outputs (stdout + $GITHUB_OUTPUT when in Actions):
 *   total, shard_count, matrix (JSON array [1..N])
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';

const perShard = Number(process.env.TESTS_PER_SHARD ?? '20');

const raw = execFileSync(
  'npx',
  ['playwright', 'test', '--list', '--reporter=json'],
  { encoding: 'utf8', env: process.env, maxBuffer: 64 * 1024 * 1024 },
);
const report = JSON.parse(raw.slice(raw.indexOf('{')));

let total = 0;
const walk = (suite) => {
  for (const spec of suite.specs ?? []) total += spec.tests?.length ?? 0;
  for (const child of suite.suites ?? []) walk(child);
};
for (const suite of report.suites ?? []) walk(suite);

const shardCount = Math.max(1, Math.ceil(total / perShard));
const matrix = Array.from({ length: shardCount }, (_, i) => i + 1);

console.log(`Selected tests: ${total}`);
console.log(`Tests per shard (max): ${perShard}`);
console.log(`Shards: ${shardCount} -> ${matrix.join(', ')}`);

if (process.env.GITHUB_OUTPUT) {
  appendFileSync(
    process.env.GITHUB_OUTPUT,
    `total=${total}\nshard_count=${shardCount}\nmatrix=${JSON.stringify(matrix)}\n`,
  );
}
