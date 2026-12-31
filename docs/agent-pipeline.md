# Agent pipeline: spec → test cases → review → specs → PR → triage

```mermaid
flowchart LR
  A[specs/*.md + docs/requirements.md] --> B[test-case-generator]
  B --> C[test-cases/test-cases.csv]
  C --> D[test-case-reviewer]
  D -->|approved| E[test-specs-generator<br/>+ Playwright MCP for locators]
  E --> F[Page objects, helpers, spec files]
  F --> G{Tests pass?}
  G -->|yes| H[pr-generate<br/>label: agent_generated]
  G -->|no| E
  I[Nightly CI failure] --> J[triage-failures]
  J -->|flaky| K[Fix PR for human review]
  J -->|test_data / env_issue / product_bug| L[Report with evidence]
```

## The five agents (`.claude/agents/`)

| Agent | Input | Output |
|-------|-------|--------|
| `test-case-generator` | `specs/*.md`, `docs/requirements.md`, CSV template | Rows in `test-cases/test-cases.csv` with FEATURE, team, TEST_TYPE, Is_Regression/Is_P1/Is_Smoke |
| `test-case-reviewer` | CSV + specs/requirements | Coverage verdict; every FR mapped to TCs; classification audit |
| `test-specs-generator` | Reviewed Regression/P1/Smoke/API rows | Page objects (reuse first), helpers, AAA specs with matching tags; runs and fixes tests |
| `pr-generate` | Green suite | PR labelled `agent_generated` with commands/results for the reviewer |
| `triage-failures` | Nightly failure + `triage-report.md` + traces | Category per failure (flaky/test_data/env_issue/product_bug); fix PR for flaky |

## Classification policy (shared by generator, reviewer, CI)

- **Smoke** — critical paths, safe post-deploy on PROD (`prod-smoke.yml`).
- **P1** — fast feedback on every PR.
- **Regression** (`Is_Regression=Yes`) — gates release; push to main + nightly.
- **API** — authenticated API contract tests.
- **Accessibility** (`@accessibility`) — Axe WCAG scans of key pages.
- A case can be several at once; tags compose and CI filters AND them.

## Guardrails

- `npm run validate:test-cases` enforces CSV ↔ spec tag consistency in CI,
  so the CSV can never silently drift from the code.
- Agents never commit `.auth/`, secrets, or reports; never merge their own PRs.
- A flaky test is a defect: triage proposes a root-cause fix, not a retry bump.
