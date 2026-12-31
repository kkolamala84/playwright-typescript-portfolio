import * as fs from 'node:fs';
import * as path from 'node:path';

export type EnvName = 'QA' | 'STAGING' | 'PROD';

export interface TestUser {
  key: string;
  username: string;
  /** Never stored in Env files; injected from SAUCE_PASSWORD / API_PASSWORD. */
  password: string;
  role: string;
  displayName: string;
}

export interface EnvConfig {
  environment: EnvName;
  baseURL: string;
  widgetsBaseURL: string;
  apiBaseURL: string;
  users: TestUser[];
  apiUsers: TestUser[];
  testData: {
    checkout: { firstName: string; lastName: string; postalCode: string };
    products: Array<{ name: string; price: number }>;
    apiSearchTerm: string;
    uploadFile: string;
  };
}

const VALID_ENVS: EnvName[] = ['QA', 'STAGING', 'PROD'];

export function currentEnv(): EnvName {
  const raw = (process.env.ENV ?? 'QA').toUpperCase();
  if (!VALID_ENVS.includes(raw as EnvName)) {
    throw new Error(`Invalid ENV="${raw}". Expected one of: ${VALID_ENVS.join(', ')}`);
  }
  return raw as EnvName;
}

/**
 * Loads config/env/Env_<ENV>.json (usernames, roles, test data — no secrets).
 * Passwords are injected from the environment: GitHub Secrets in CI
 * (secrets.SAUCE_PASSWORD / secrets.API_PASSWORD), exported vars locally.
 */
export function loadEnvConfig(): EnvConfig {
  const env = currentEnv();
  const file = path.resolve(__dirname, '..', '..', 'config', 'env', `Env_${env}.json`);
  if (!fs.existsSync(file)) throw new Error(`Environment file not found: ${file}`);
  const config = JSON.parse(fs.readFileSync(file, 'utf8')) as EnvConfig;

  config.baseURL = process.env.BASE_URL ?? config.baseURL;
  config.apiBaseURL = process.env.API_BASE_URL ?? config.apiBaseURL;
  config.widgetsBaseURL = process.env.WIDGETS_BASE_URL ?? config.widgetsBaseURL;
  config.users = config.users.map((u) => ({ ...u, password: process.env.SAUCE_PASSWORD ?? '' }));
  config.apiUsers = config.apiUsers.map((u) => ({ ...u, password: process.env.API_PASSWORD ?? '' }));
  return config;
}

export function userByKey(config: EnvConfig, key: string): TestUser {
  const user = config.users.find((u) => u.key === key);
  if (!user) throw new Error(`No UI user with key "${key}" in Env_${config.environment}.json`);
  if (!user.password) {
    throw new Error(
      'SAUCE_PASSWORD is not set. In CI it comes from GitHub Secrets ' +
        '(gh secret set SAUCE_PASSWORD); locally export it before running tests.',
    );
  }
  return user;
}

export function apiUserByKey(config: EnvConfig, key = 'apiAdmin'): TestUser {
  const user = config.apiUsers.find((u) => u.key === key);
  if (!user) throw new Error(`No API user with key "${key}" in Env_${config.environment}.json`);
  if (!user.password) {
    throw new Error(
      'API_PASSWORD is not set. In CI it comes from GitHub Secrets ' +
        '(gh secret set API_PASSWORD); locally export it before running tests.',
    );
  }
  return user;
}

/**
 * Corporate/sandbox proxy support: Playwright does not read HTTP(S)_PROXY
 * env vars by itself, so translate them into Playwright's proxy option.
 * Returns undefined when no proxy is configured (normal local/CI runs).
 */
export function proxyFromEnv(): { server: string; username?: string; password?: string; bypass?: string } | undefined {
  const raw = process.env.HTTPS_PROXY ?? process.env.https_proxy ?? process.env.HTTP_PROXY ?? process.env.http_proxy;
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    return {
      server: `${url.protocol}//${url.host}`,
      ...(url.username ? { username: decodeURIComponent(url.username) } : {}),
      ...(url.password ? { password: decodeURIComponent(url.password) } : {}),
      // Respect NO_PROXY so localhost/internal hosts are never proxied.
      ...((process.env.NO_PROXY ?? process.env.no_proxy)
        ? { bypass: process.env.NO_PROXY ?? process.env.no_proxy }
        : {}),
    };
  } catch {
    return undefined;
  }
}
