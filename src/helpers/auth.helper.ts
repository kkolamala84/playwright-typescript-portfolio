import * as fs from 'node:fs';
import * as path from 'node:path';
import { randomUUID } from 'node:crypto';
import type { Browser } from '@playwright/test';
import { loadEnvConfig, proxyFromEnv, userByKey, type TestUser } from '../config/env';
import { signInAs } from './sign-in.helper';

/**
 * Race-safe, multi-user storageState.
 *
 * Files: .auth/<username>_<ENV>.json   e.g. .auth/standard_user_QA.json
 * (git-ignored; one file per user + role + environment).
 *
 * Parallel problem: N workers start at once, the auth file does not exist
 * yet, and every worker tries to create it. Without coordination they
 * overwrite each other and some read a half-written JSON.
 *
 * Solution — double-checked locking with an atomic mkdir lock:
 *  1. Fast path: a valid, fresh file already exists -> return it.
 *  2. Otherwise try to acquire .auth/.locks/<file>.lock via mkdir.
 *     mkdir is atomic: exactly one worker wins, across processes.
 *  3. Losers poll until the winner publishes a valid file (or the lock
 *     goes stale, e.g. the winner crashed, and they take over).
 *  4. The winner re-checks validity inside the lock, signs in once,
 *     writes storageState to a unique temp file in the same directory,
 *     validates the JSON, then rename()s it over the final path.
 *     rename within one filesystem is atomic, so readers only ever see
 *     the old complete file or the new complete file — never a partial.
 */

const AUTH_DIR = path.resolve(__dirname, '..', '..', '.auth');
const LOCK_WAIT_MS = 120_000;
const LOCK_STALE_MS = 90_000;
const POLL_MS = 200;

export function authFilePath(user: TestUser, env = loadEnvConfig().environment): string {
  return path.join(AUTH_DIR, `${user.username}_${env}.json`);
}

function ttlMs(): number {
  const hours = Number(process.env.AUTH_TTL_HOURS ?? '12');
  return (Number.isFinite(hours) && hours > 0 ? hours : 12) * 60 * 60 * 1000;
}

export function isValidAuthFile(file: string): boolean {
  try {
    const stat = fs.statSync(file);
    if (Date.now() - stat.mtimeMs > ttlMs()) return false;
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    return Array.isArray(parsed.cookies) && Array.isArray(parsed.origins);
  } catch {
    return false;
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function acquireLock(lockDir: string, authFile: string): Promise<boolean> {
  const deadline = Date.now() + LOCK_WAIT_MS;
  for (;;) {
    try {
      fs.mkdirSync(lockDir); // atomic: one winner only
      return true;
    } catch (err: any) {
      if (err?.code !== 'EEXIST') throw err;
    }
    // Someone else is creating it. Wait for them to publish.
    if (isValidAuthFile(authFile)) return false;
    try {
      const age = Date.now() - fs.statSync(lockDir).mtimeMs;
      if (age > LOCK_STALE_MS) fs.rmdirSync(lockDir); // crashed owner: take over
    } catch {
      /* lock released between checks; loop and retry */
    }
    if (Date.now() > deadline) {
      throw new Error(`Timed out waiting for auth file ${authFile} (lock: ${lockDir})`);
    }
    await sleep(POLL_MS);
  }
}

/** Returns the path to a valid storageState file for the user, creating it exactly once. */
export async function ensureAuthState(browser: Browser, userKey: string): Promise<string> {
  const config = loadEnvConfig();
  const user = userByKey(config, userKey);
  const file = authFilePath(user, config.environment);

  if (isValidAuthFile(file)) return file; // fast path, no lock

  fs.mkdirSync(path.join(AUTH_DIR, '.locks'), { recursive: true });
  const lockDir = path.join(AUTH_DIR, '.locks', `${path.basename(file)}.lock`);
  const acquired = await acquireLock(lockDir, file);
  if (!acquired) return file; // another worker published it while we waited

  try {
    if (isValidAuthFile(file)) return file; // double-check inside the lock
    const context = await browser.newContext({ baseURL: config.baseURL, proxy: proxyFromEnv() });
    try {
      const page = await context.newPage();
      await signInAs(page, user);
      const tmp = `${file}.tmp-${process.pid}-${randomUUID()}`;
      await context.storageState({ path: tmp });
      // Validate before publishing, then atomically rename into place.
      JSON.parse(fs.readFileSync(tmp, 'utf8'));
      fs.renameSync(tmp, file);
    } finally {
      await context.close();
    }
    return file;
  } finally {
    try {
      fs.rmdirSync(lockDir);
    } catch {
      /* already gone */
    }
  }
}
