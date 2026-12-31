# Test cases

- `test-case-template.csv` — the standard template. Any tester can execute
  a row manually: preconditions, numbered steps, test data, expected result.
- `test-cases.csv` — the 55 cases for this repo. `TC_ID` prefixes every
  Playwright test title; `FEATURE` becomes the `@feature-*` tag;
  `Is_Regression=Yes` gates releases, `Is_Smoke=Yes` is the post-deploy
  PROD set, `Is_P1=Yes` is the fast PR set. A case can be all three.
- `npm run validate:test-cases` enforces CSV ↔ spec tag consistency in CI.
