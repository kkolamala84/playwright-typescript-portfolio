import { request, type APIRequestContext, type APIResponse } from '@playwright/test';
import { apiUserByKey, loadEnvConfig, proxyFromEnv } from '../config/env';

/**
 * DummyJSON client (public practice API with real JWT login).
 * The login token is fetched once per worker process and shared by that
 * worker's tests via a module-level promise — parallel workers each log
 * in once, nobody logs in per test.
 */
let tokenPromise: Promise<string> | undefined;

export async function loginForToken(): Promise<string> {
  if (!tokenPromise) {
    tokenPromise = (async () => {
      const config = loadEnvConfig();
      const user = apiUserByKey(config);
      const ctx = await request.newContext({ baseURL: config.apiBaseURL, proxy: proxyFromEnv() });
      try {
        const res = await ctx.post('/auth/login', {
          data: { username: user.username, password: user.password, expiresInMins: 30 },
        });
        if (!res.ok()) throw new Error(`API login failed: ${res.status()} ${await res.text()}`);
        const body = await res.json();
        return body.accessToken as string;
      } finally {
        await ctx.dispose();
      }
    })();
    // Do not cache a failure for the whole worker.
    tokenPromise.catch(() => (tokenPromise = undefined));
  }
  return tokenPromise;
}

export class DummyJsonApi {
  private constructor(private readonly ctx: APIRequestContext) {}

  static async authenticated(): Promise<DummyJsonApi> {
    const config = loadEnvConfig();
    const token = await loginForToken();
    const ctx = await request.newContext({
      baseURL: config.apiBaseURL,
      proxy: proxyFromEnv(),
      extraHTTPHeaders: { Authorization: `Bearer ${token}` },
    });
    return new DummyJsonApi(ctx);
  }

  static async anonymous(): Promise<DummyJsonApi> {
    const config = loadEnvConfig();
    return new DummyJsonApi(await request.newContext({ baseURL: config.apiBaseURL, proxy: proxyFromEnv() }));
  }

  // One retry on network-level errors only (ECONNRESET, socket hang up):
  // public APIs and proxies reset connections under parallel load, and a
  // reset says nothing about the product. HTTP error statuses are never
  // retried — those are the assertions.
  private async withNetworkRetry<T>(call: () => Promise<T>): Promise<T> {
    try {
      return await call();
    } catch (err) {
      if (!/ECONNRESET|socket hang up|ECONNREFUSED|ETIMEDOUT/i.test(String(err))) throw err;
      await new Promise((r) => setTimeout(r, 500));
      return call();
    }
  }

  get(path: string): Promise<APIResponse> {
    return this.withNetworkRetry(() => this.ctx.get(path, { timeout: 30_000 }));
  }

  post(path: string, data: unknown): Promise<APIResponse> {
    return this.withNetworkRetry(() => this.ctx.post(path, { data, timeout: 30_000 }));
  }

  async dispose(): Promise<void> {
    await this.ctx.dispose();
  }
}
