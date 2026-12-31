# Claude Code + Playwright MCP — how they fit this repo

## The short version

- **Claude Code subagents** (`.claude/agents/*.md`) are specialised assistants
  with their own context window, instructions, and tool access. This repo
  ships five: test-case-generator, test-case-reviewer, test-specs-generator,
  pr-generate, triage-failures.
- **Playwright MCP** (`@playwright/mcp`, configured in `.mcp.json`) is
  Microsoft's Model Context Protocol server that lets an agent drive a real
  browser. It reads the page through the **accessibility tree** (roles,
  labels, names) rather than pixels, which is exactly the information needed
  to write good `getByRole`/`getByLabel` locators.
- MCP is for **authoring and exploration** (discover locators, check a flow).
  CI runs **deterministic Playwright specs only** — an agent deciding steps
  anew on every run is not a regression gate.

## Setup

```bash
# Node 20+ required. The MCP server is pinned in .mcp.json and started
# on demand via npx; --isolated keeps its browser profile in memory so it
# never touches your real browser session or the repo's .auth/ files.
claude          # from the repo root; approve the project MCP server
/mcp            # verify the playwright server is connected
```

Equivalent manual registration:

```bash
claude mcp add --scope project playwright -- npx @playwright/mcp@latest --isolated
```

## How the agents use it

| Agent | MCP use |
|-------|---------|
| test-case-generator | None — works from specs/requirements |
| test-case-reviewer | None — read-only review + validator script |
| test-specs-generator | Navigate/snapshot pages to discover locators before writing specs |
| pr-generate | None — git/gh only, after tests pass |
| triage-failures | Optionally reproduce a failure live to confirm the category |

## Safety notes

- Playwright MCP is **not a security boundary**: it can act with whatever
  session it is given. `--isolated` + public demo sites keep that risk
  contained here. Never point it at a production account.
- Deny the arbitrary-code tool in Claude Code permissions if your policy
  requires it: `mcp__playwright__browser_run_code_unsafe`.
- Generated code is reviewed like any other code: the PR agent labels PRs
  `agent_generated` precisely so a human reviews them thoroughly.
- `CLAUDE.md` carries the repo conventions every agent must follow
  (sign-in helper, race-safe auth, AAA, tags, no fixed sleeps).
