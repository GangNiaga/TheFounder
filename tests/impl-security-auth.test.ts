/**
 * Lane A — implementation tests for the auth / credentials / gate findings.
 *
 *   H-1  the cron self-tick carries a real signed session, not the raw secret
 *   H-3  .env.local writes are atomic (temp + rename) and serialised
 *   M-1  one upsertEnvLocal, one path resolver
 *   M-3  throttle buckets are per route, so login cannot lock password change
 *   M-5  ?next= can only point back into this app
 *   L-4  webhooks are an exact-path allowlist, not a prefix
 *   L-7  the keys route never copies a secret into process.env
 *   L-9  push auth reuses the gate's decision table
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import {
  SESSION_SECRET_KEY,
  clientKey,
  newSessionCookieValue,
  readAuthState,
  resetThrottle,
  rotateSession,
  sessionIsValid,
  setPassword,
} from '@/lib/auth';
import { tickHeaders } from '@/lib/cron-loop';
import { readEnvLocal, removeEnvLocal, upsertEnvLocal } from '@/lib/creds';
import { upsertEnvLocal as upsertEnvLocalFromKeys } from '@/lib/keys';
import { WEBHOOK_PATHS, isOpenPath, safeNextPath } from '@/lib/auth-gate';
import { authorizePush } from '@/lib/push-auth';

let dir: string;
let envFile: string;

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fndr-impl-sec-'));
  envFile = path.join(dir, '.env.local');
  vi.stubEnv('GLADOS_ENV_LOCAL', envFile);
  resetThrottle();
});

afterEach(() => {
  vi.unstubAllEnvs();
  try {
    fs.rmSync(dir, { recursive: true, force: true });
  } catch {
    /* best effort */
  }
});

const readFile = () => fs.readFileSync(envFile, 'utf8');

const json = (pathname: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request(`http://localhost${pathname}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });

/* ────────────────────────────── H-1 ────────────────────────────── */

describe('H-1: the cron tick authenticates with a signed session', () => {
  test('no password set → no cookie (the gate allows loopback anyway)', () => {
    expect(tickHeaders()).toEqual({});
  });

  test('the cookie header is a valid session, and the raw secret is not', () => {
    const secret = setPassword('a fine passphrase');
    const headers = tickHeaders();
    const value = /^glados_session=(.*)$/.exec(headers.cookie ?? '')?.[1];
    expect(value).toBeTruthy();
    expect(decodeURIComponent(value!)).not.toBe(secret);
    expect(sessionIsValid(decodeURIComponent(value!))).toBe(true);
    // The old header sent the secret itself; sessionIsValid() must reject it.
    expect(sessionIsValid(secret)).toBe(false);
    expect(readAuthState().sessionSecret).toBe(secret);
  });

  test('a secret rotated after "boot" still yields a working tick cookie (no restart needed)', () => {
    setPassword('a fine passphrase');
    const first = tickHeaders().cookie;
    const rotated = rotateSession();
    const second = tickHeaders().cookie;
    expect(second).not.toBe(first);
    const value = decodeURIComponent(/^glados_session=(.*)$/.exec(second ?? '')![1]);
    expect(sessionIsValid(value)).toBe(true);
    expect(readFile()).toContain(`${SESSION_SECRET_KEY}=${rotated}`);
  });
});

/* ────────────────────────────── H-3 ────────────────────────────── */

describe('H-3: .env.local writes are atomic and preserve unrelated lines', () => {
  test('updates in place, keeps comments and unknown keys verbatim, leaves no temp/lock files', () => {
    fs.writeFileSync(envFile, '# keep this comment\nUNRELATED_KEY=untouched\nTARGET_KEY=old\n\n');
    upsertEnvLocal({ TARGET_KEY: 'new', ADDED_KEY: 'added' });

    const raw = readFile();
    expect(raw).toContain('# keep this comment');
    expect(raw).toContain('UNRELATED_KEY=untouched');
    expect(raw).toContain('TARGET_KEY=new');
    expect(raw).not.toContain('TARGET_KEY=old');
    expect(raw.trimEnd().endsWith('ADDED_KEY=added')).toBe(true);
    expect(raw.match(/TARGET_KEY=/g)).toHaveLength(1);
    // temp + lock files are gone: the directory holds only the env file
    expect(fs.readdirSync(dir)).toEqual(['.env.local']);
  });

  test('a stale lock left by a killed writer is reaped, not obeyed', () => {
    fs.writeFileSync(envFile, 'A_KEY=1\n');
    const lock = `${envFile}.lock`;
    fs.writeFileSync(lock, '');
    const old = new Date(Date.now() - 60_000);
    fs.utimesSync(lock, old, old);

    upsertEnvLocal({ B_KEY: '2' });
    expect(readEnvLocal()).toMatchObject({ A_KEY: '1', B_KEY: '2' });
    expect(fs.existsSync(lock)).toBe(false);
  });

  test('repeated writes never truncate or drop earlier keys', () => {
    for (let i = 0; i < 40; i += 1) {
      upsertEnvLocal({ [`KEY_${i}`]: String(i) });
      if (i % 7 === 0) upsertEnvLocal({ KEY_0: `rewritten-${i}` });
    }
    const env = readEnvLocal();
    // KEY_0 is deliberately rewritten on every 7th pass, so it holds the last rewrite.
    for (let i = 1; i < 40; i += 1) expect(env[`KEY_${i}`], `KEY_${i}`).toBe(String(i));
    expect(env.KEY_0).toBe('rewritten-35');
  });

  test('removeEnvLocal keeps the other lines and the file mode is owner-only where honoured', () => {
    fs.writeFileSync(envFile, 'A_KEY=1\nB_KEY=2\n');
    removeEnvLocal(['A_KEY']);
    expect(readFile()).toBe('B_KEY=2\n');
    if (process.platform !== 'win32') {
      expect(fs.statSync(envFile).mode & 0o777).toBe(0o600);
    }
  });

  test('a key or value that would inject a line is rejected before anything is written', () => {
    fs.writeFileSync(envFile, 'SAFE_KEY=1\n');
    expect(() => upsertEnvLocal({ 'BAD NAME': 'x' })).toThrow();
    expect(() => upsertEnvLocal({ BAD_KEY: 'a\nb' })).toThrow();
    expect(() => upsertEnvLocal(envFile, 'bad-name', 'x')).toThrow();
    expect(readFile()).toBe('SAFE_KEY=1\n');
  });
});

/* ────────────────────────────── M-1 ────────────────────────────── */

describe('M-1: one implementation, one path resolver', () => {
  test('lib/keys re-exports the lib/creds function (one writer, no second copy)', () => {
    expect(upsertEnvLocalFromKeys).toBe(upsertEnvLocal);
  });

  test('POST /api/keys writes through GLADOS_ENV_LOCAL, not process.cwd()', async () => {
    const { POST } = await import('@/app/api/keys/route');
    const real = path.join(process.cwd(), '.env.local');
    const before = fs.existsSync(real) ? fs.readFileSync(real, 'utf8') : null;
    const res = await POST(json('', { envVar: 'SLACK_BOT_TOKEN', value: 'xoxb-test-1234' }));
    expect(res.status).toBe(200);
    // the resolver every reader uses, not a third path
    expect(readEnvLocal().SLACK_BOT_TOKEN).toBe('xoxb-test-1234');
    expect(readFile()).toContain('SLACK_BOT_TOKEN=xoxb-test-1234');
    // the checkout's own .env.local was not touched
    const after = fs.existsSync(real) ? fs.readFileSync(real, 'utf8') : null;
    expect(after).toBe(before);
  });

  test('the keys route no longer hard-codes the file path', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'app', 'api', 'keys', 'route.ts'), 'utf8');
    expect(src).not.toMatch(/process\.cwd\(\)/);
    expect(src).not.toMatch(/ENV_LOCAL\s*=/);
    expect(src).toContain("from '@/lib/creds'");
  });
});

/* ────────────────────────────── M-3 ────────────────────────────── */

describe('M-3: throttle buckets are separated by route', () => {
  test('login and password change key differently for the same client', () => {
    const login = clientKey(new Request('http://localhost/api/auth/login', { method: 'POST' }));
    const password = clientKey(new Request('http://localhost/api/auth/password', { method: 'POST' }));
    expect(login).not.toBe(password);
    expect(login.endsWith('|local')).toBe(true);
    expect(password.endsWith('|local')).toBe(true);
  });

  test('a trusted proxy still separates per source address', () => {
    vi.stubEnv('GLADOS_TRUST_PROXY', '1');
    const one = clientKey(new Request('http://localhost/api/auth/login', { headers: { 'x-forwarded-for': '10.0.0.1' } }));
    const two = clientKey(new Request('http://localhost/api/auth/login', { headers: { 'x-forwarded-for': '10.0.0.2' } }));
    expect(one).toContain('10.0.0.1');
    expect(one).not.toBe(two);
  });

  test('eight bad logins do not lock the password-change route', async () => {
    const login = await import('@/app/api/auth/login/route');
    const password = await import('@/app/api/auth/password/route');
    setPassword('a fine passphrase');

    for (let i = 0; i < 8; i += 1) {
      const res = await login.POST(json('/api/auth/login', { password: 'bad' }));
      expect(res.status, `attempt ${i}`).toBe(401);
    }
    const locked = await login.POST(json('/api/auth/login', { password: 'a fine passphrase' }));
    expect(locked.status).toBe(429);

    const recovered = await password.POST(json('/api/auth/password', { action: 'rotate', current: 'a fine passphrase' }));
    expect(recovered.status).toBe(200);
  });
});

/* ────────────────────────────── M-5 ────────────────────────────── */

describe('M-5: ?next= cannot leave the app', () => {
  test('relative paths are kept', () => {
    expect(safeNextPath('/deals')).toBe('/deals');
    expect(safeNextPath('/lab/v2?tab=2')).toBe('/lab/v2?tab=2');
    expect(safeNextPath('  /setup  ')).toBe('/setup');
  });

  test('absolute, protocol-relative, backslash and control-character tricks fall back to /', () => {
    for (const raw of [
      'https://evil.example/login',
      'http://evil.example',
      '//evil.example',
      '///evil.example',
      '/\\evil.example',
      '\\\\evil.example',
      'javascript:alert(1)',
      '/a\tb',
      '/a\nb',
      'deals',
      '',
      '   ',
    ]) {
      expect(safeNextPath(raw), raw).toBe('/');
    }
    expect(safeNextPath(null)).toBe('/');
    expect(safeNextPath(undefined)).toBe('/');
  });

  test('the login form uses the sanitiser, not the raw parameter', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'components', 'LoginForm.tsx'), 'utf8');
    expect(src).toContain("safeNextPath(params.get('next'))");
    expect(src).not.toMatch(/replace\(params\.get\('next'\)/);
  });
});

/* ────────────────────────────── L-4 ────────────────────────────── */

describe('L-4: webhooks are an exact-path allowlist', () => {
  test('only the real route is open', () => {
    expect(isOpenPath('/api/webhooks/manychat')).toBe(true);
    expect(isOpenPath('/api/webhooks/manychat/')).toBe(true);
    for (const p of [
      '/api/webhooks/',
      '/api/webhooks',
      '/api/webhooks/anything-else',
      '/api/webhooks/x/../keys',
      '/api/webhooks/%2e%2e/keys',
      '/api/webhooks/manychat/../keys',
      '/api/webhooks/manychat/sub',
    ]) {
      expect(isOpenPath(p), p).toBe(false);
    }
  });

  test('every route that actually exists is listed (no silent open prefix)', () => {
    const webhooksDir = path.join(process.cwd(), 'app', 'api', 'webhooks');
    const present = fs
      .readdirSync(webhooksDir, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => `/api/webhooks/${e.name}`);
    expect(present.length).toBeGreaterThan(0);
    expect([...WEBHOOK_PATHS].sort()).toEqual(present.sort());
  });
});

/* ────────────────────────────── L-7 ────────────────────────────── */

describe('L-7: the keys route never mutates process.env', () => {
  test('a saved key lands in the env file only', async () => {
    const { POST } = await import('@/app/api/keys/route');
    delete process.env.WHOP_API_KEY;
    const res = await POST(json('', { envVar: 'WHOP_API_KEY', value: 'whop-live-9999' }));
    expect(res.status).toBe(200);
    expect(readEnvLocal().WHOP_API_KEY).toBe('whop-live-9999');
    expect(process.env.WHOP_API_KEY).toBeUndefined();
    // and it is visible to the shared reader, which always reads the file fresh
    const { runtimeEnv } = await import('@/lib/creds');
    expect(runtimeEnv().WHOP_API_KEY).toBe('whop-live-9999');
  });

  test('the route contains no process.env assignment', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'app', 'api', 'keys', 'route.ts'), 'utf8');
    expect(src).not.toMatch(/process\.env\s*\[/);
    expect(src).not.toMatch(/process\.env\.\w+\s*=/);
  });
});

/* ────────────────────────────── L-9 ────────────────────────────── */

describe('L-9: push auth uses the gate decision table', () => {
  const push = (opts: { url?: string; method?: string; headers?: Record<string, string> } = {}) =>
    new Request(opts.url ?? 'http://127.0.0.1:4100/api/trading/snapshot', {
      method: opts.method ?? 'POST',
      headers: { host: '127.0.0.1:4100', ...opts.headers },
    });

  test('no password + loopback → allowed without a token', () => {
    expect(authorizePush(push(), 'TRADING_PUSH_TOKEN')).toEqual({ ok: true, via: 'session' });
  });

  test('a Request with no Host header is judged by the URL host, not treated as remote', () => {
    // In-process callers (tests, scripts, internal fetch) may omit Host.
    const bare = new Request('http://127.0.0.1:4100/api/trading/limits', { method: 'GET' });
    expect(bare.headers.get('host')).toBeNull();
    expect(authorizePush(bare, 'TRADING_PUSH_TOKEN')).toEqual({ ok: true, via: 'session' });
    const remote = new Request('http://100.64.0.10:4100/api/trading/limits', { method: 'GET' });
    expect(authorizePush(remote, 'TRADING_PUSH_TOKEN')).toMatchObject({ ok: false, status: 401 });
  });

  test('no password + a non-loopback host → 401 (never "open")', () => {
    const res = authorizePush(push({ headers: { host: '100.64.0.10:4100' } }), 'TRADING_PUSH_TOKEN');
    expect(res).toMatchObject({ ok: false, status: 401 });
  });

  test('password set: no cookie → 401, valid session cookie → session access', () => {
    setPassword('a fine passphrase');
    expect(authorizePush(push(), 'TRADING_PUSH_TOKEN')).toMatchObject({ ok: false, status: 401 });
    const cookie = `glados_session=${newSessionCookieValue()}`;
    expect(authorizePush(push({ headers: { cookie } }), 'TRADING_PUSH_TOKEN')).toEqual({ ok: true, via: 'session' });
  });

  test('a cross-origin write is refused even with a session', () => {
    setPassword('a fine passphrase');
    const cookie = `glados_session=${newSessionCookieValue()}`;
    const res = authorizePush(push({ headers: { cookie, origin: 'https://evil.example' } }), 'TRADING_PUSH_TOKEN');
    expect(res).toEqual({ ok: false, status: 403, error: 'cross-origin push refused' });
  });

  test('a configured bearer token still wins, and a wrong one is rejected', () => {
    setPassword('a fine passphrase');
    upsertEnvLocal({ TRADING_PUSH_TOKEN: 'tok-123' });
    expect(authorizePush(push({ headers: { authorization: 'Bearer tok-123' } }), 'TRADING_PUSH_TOKEN')).toEqual({
      ok: true,
      via: 'token',
    });
    expect(authorizePush(push({ headers: { authorization: 'Bearer nope' } }), 'TRADING_PUSH_TOKEN')).toMatchObject({
      ok: false,
      status: 401,
    });
  });
});
