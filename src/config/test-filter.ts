/**
 * Translates TEST_TYPE / TEAM / FEATURE env vars into a Playwright grep.
 * Tags on every test look like: @smoke @p1 @regression @api
 *                                @team-alpha @feature-login
 * Multiple filters combine with AND via regex lookaheads.
 */
export function grepFromEnv(): RegExp | undefined {
  const parts: string[] = [];

  const testType = (process.env.TEST_TYPE ?? 'All').toLowerCase();
  const typeTag: Record<string, string> = {
    smoke: '@smoke',
    p1: '@p1',
    regression: '@regression',
    api: '@api',
    accessibility: '@accessibility',
  };
  if (testType !== 'all') {
    const tag = typeTag[testType];
    if (!tag) throw new Error(`Invalid TEST_TYPE="${process.env.TEST_TYPE}". Use Smoke|P1|Regression|API|Accessibility|All`);
    parts.push(tag);
  }

  const team = (process.env.TEAM ?? 'all').toLowerCase().replace(/^team-/, '');
  if (team !== 'all') {
    if (!['alpha', 'beta', 'gamma'].includes(team)) {
      throw new Error(`Invalid TEAM="${process.env.TEAM}". Use alpha|beta|gamma|all`);
    }
    parts.push(`@team-${team}`);
  }

  const feature = (process.env.FEATURE ?? 'all').toLowerCase();
  if (feature !== 'all') parts.push(`@feature-${feature}`);

  if (parts.length === 0) return undefined;
  return new RegExp(parts.map((p) => `(?=.*${p}\\b)`).join(''));
}
