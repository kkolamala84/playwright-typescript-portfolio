#!/usr/bin/env node
/**
 * Keeps test-cases/test-cases.csv honest: every row must map to a real
 * spec test (by TC id), required columns must be filled, and the
 * Is_Regression / Is_P1 / Is_Smoke flags must match the tags in code.
 * Run by CI and by the Test_Case_Reviewer agent.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;

function parseCsv(text) {
  const rows = [];
  let row = [], field = '', inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') inQuotes = false;
      else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (c !== '\r') field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [header, ...data] = rows.filter((r) => r.some((c) => c.trim()));
  return data.map((r) => Object.fromEntries(header.map((h, i) => [h.trim(), (r[i] ?? '').trim()])));
}

function specFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? specFiles(p) : name.endsWith('.spec.ts') ? [p] : [];
  });
}

const cases = parseCsv(readFileSync(join(root, 'test-cases/test-cases.csv'), 'utf8'));
const specText = specFiles(join(root, 'tests')).map((f) => readFileSync(f, 'utf8')).join('\n');

const required = ['TC_ID', 'FEATURE', 'Title', 'Team', 'TEST_TYPE', 'Is_Regression', 'Is_P1', 'Is_Smoke', 'Steps', 'Expected_Result', 'Spec_File'];
const errors = [];

for (const tc of cases) {
  for (const col of required) {
    if (!tc[col]) errors.push(`${tc.TC_ID || '?'}: missing ${col}`);
  }
  const block = specText.match(new RegExp(`test\\('${tc.TC_ID} [^']+',\\s*\\{ tag: \\[([^\\]]*)\\]`));
  if (!block) { errors.push(`${tc.TC_ID}: no spec test with tags found`); continue; }
  const tags = block[1];
  const check = (flag, tag) => {
    const yes = tc[flag].toLowerCase() === 'yes';
    if (yes !== tags.includes(tag)) errors.push(`${tc.TC_ID}: ${flag}=${tc[flag]} but tag ${tag} ${tags.includes(tag) ? 'present' : 'absent'} in spec`);
  };
  check('Is_Regression', '@regression');
  check('Is_P1', '@p1');
  check('Is_Smoke', '@smoke');
  if (!tags.includes(`@feature-${tc.FEATURE}`)) errors.push(`${tc.TC_ID}: FEATURE=${tc.FEATURE} tag missing in spec`);
  if (!tags.includes(`@team-${tc.Team}`)) errors.push(`${tc.TC_ID}: Team=${tc.Team} tag missing in spec`);
}

const specIds = [...specText.matchAll(/TC-\d{3}/g)].map((m) => m[0]);
const uniqueSpecIds = new Set(specIds);
if (uniqueSpecIds.size !== cases.length) {
  errors.push(`Spec TC ids (${uniqueSpecIds.size}) != CSV rows (${cases.length})`);
}

if (errors.length) {
  console.error(`✗ ${errors.length} problem(s):\n` + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}
console.log(`✓ ${cases.length} test cases validated against spec tags`);
