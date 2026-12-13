/**
 * Lane A — implementation tests for the middleware cache (M-2) and the SWR
 * memo bounds (L-10).
 *
 *   M-2  one probe per distinct real session, one shared bucket for junk
 *        cookies, and a full cache evicts its oldest entry instead of
 *        clearing itself (a cookie flood must not stampede the node probe)
 *   L-10 the SWR memo is bounded: expired entries go, then the oldest, so a
 *        credential rotation (new keyTag → new keys) cannot grow it forever
 */
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { invalidateSwr, lastSwr, swr, swrStoreSize } from '@/lib/swr';

/**
 * The probe cache lives at module scope (it is the edge runtime's process-wide
 * memo), so every test gets a fresh copy of the module: that is exactly the
 * cold-start state a real server boots into.
 */
const loadMiddleware = async () => (await import('@/middleware')).middleware;

/* ────────────────────────────── M-2 ────────────────────────────── */

/** A syntactically real session cookie: 48 hex id + '.' + 32 hex signature. */
const sessionCookie = (seed: number): string =>
  `${seed.toString(16).padStart(48, '0')}.${'a'.repeat(32)}`;

const request = (pathname: string, cookie?: string): NextRequest =>
  new NextRequest(`http://localhost:4100${pathname}`, {
    headers: cookie ? { host: 'localhost:4100', cookie: `glados_session=${cookie}` } : { host: 'localhost:4100' },
  });

describe('M-2: the middleware probe cache is bounded and junk-proof', () => {
  let probes: number;

  beforeEach(() => {
    vi.resetModules();
    probes = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        probes += 1;
        return new Response(JSON.stringify({ configured: true, authed: false }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test('a flood of junk cookies costs ONE probe, not one per request', async () => {
    const middleware = await loadMiddleware();
    for (let i = 0; i < 50; i += 1) {
      await middleware(request('/dashboard', `junk-${i}-${'x'.repeat(i)}`));
    }
    // distinct values, one shared anonymous bucket
    expect(probes).toBe(1);
  });

  test('an oversize cookie is bucketed like junk (no unbounded cache key)', async () => {
    const middleware = await loadMiddleware();
    const huge = 'z'.repeat(8_000);
    await middleware(request('/dashboard', huge));
    await middleware(request('/dashboard', `${huge}y`));
    await middleware(request('/dashboard', 'short-junk'));
    // three different junk values, one probe between them
    expect(probes).toBe(1);
  });

  test('the same real session is probed once inside the TTL', async () => {
    const middleware = await loadMiddleware();
    const cookie = sessionCookie(1);
    await middleware(request('/dashboard', cookie));
    await middleware(request('/dashboard', cookie));
    await middleware(request('/dashboard', cookie));
    expect(probes).toBe(1);
  });

  test('a full cache evicts the oldest entry only — it never clears itself', async () => {
    const middleware = await loadMiddleware();
    // Fill past CACHE_MAX (500) with real-shaped cookies, one probe each.
    for (let i = 1; i <= 520; i += 1) {
      await middleware(request('/dashboard', sessionCookie(i)));
    }
    expect(probes).toBe(520);

    // The most recent ones are still cached: no new probe.
    await middleware(request('/dashboard', sessionCookie(520)));
    await middleware(request('/dashboard', sessionCookie(500)));
    expect(probes).toBe(520);

    // The oldest one was evicted: re-probing it is expected and proves the map
    // was trimmed one-at-a-time rather than emptied (a clear() would re-probe
    // ~500 sessions here, not 1).
    await middleware(request('/dashboard', sessionCookie(1)));
    expect(probes).toBe(521);
  });
});

/* ───────────────────── Vercel deployment probe ───────────────────── */

describe('Vercel: the auth probe targets the platform deployment URL', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('VERCEL', '1');
    vi.stubEnv('VERCEL_URL', 'thefounder-abc123-gangniagamy-1081s-projects.vercel.app');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  test('it never probes a loopback port that does not exist in the deployment', async () => {
    let probeUrl = '';
    const fetchMock = vi.fn(async (input: string | URL | Request) => {
      probeUrl = String(input);
      return new Response(JSON.stringify({ configured: true, authed: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    const { middleware } = await import('@/middleware');
    const cookie = sessionCookie(7);
    const req = new NextRequest('https://fndr.gangniaga.my/api/chats', {
      headers: {
        host: 'fndr.gangniaga.my',
        'x-forwarded-proto': 'https',
        cookie: `glados_session=${cookie}`,
      },
    });

    const res = await middleware(req);

    expect(res.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(probeUrl).toBe(
      'https://thefounder-abc123-gangniagamy-1081s-projects.vercel.app/api/auth/check',
    );
  });
});

/* ────────────────────────────── L-10 ────────────────────────────── */

describe('L-10: the SWR memo is bounded', () => {
  const load = (value: string) => async () => value;

  beforeEach(() => {
    invalidateSwr();
  });

  test('a key explosion is trimmed to the ceiling, newest kept', async () => {
    for (let i = 0; i < 700; i += 1) {
      await swr(`rot:${i}`, { freshMs: 60_000, maxStaleMs: 600_000, force: true }, load(`v${i}`));
    }
    expect(swrStoreSize()).toBeLessThanOrEqual(500);
    // the newest keys survived; the earliest ones were evicted
    expect(lastSwr<string>('rot:699')).toBe('v699');
    expect(lastSwr<string>('rot:698')).toBe('v698');
    expect(lastSwr<string>('rot:0')).toBeUndefined();
  });

  test('entries past the hard TTL are dropped even with room to spare', async () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
      await swr('old:one', { freshMs: 60_000, maxStaleMs: 120_000, force: true }, load('old'));
      expect(lastSwr<string>('old:one')).toBe('old');

      // 25 hours later: past HARD_TTL_MS, so the sweep drops it
      vi.setSystemTime(new Date('2026-01-02T01:00:00Z'));
      await swr('new:one', { freshMs: 60_000, maxStaleMs: 120_000, force: true }, load('new'));
      expect(lastSwr<string>('old:one')).toBeUndefined();
      expect(lastSwr<string>('new:one')).toBe('new');
    } finally {
      vi.useRealTimers();
    }
  });

  test('invalidateSwr(prefix) still drops matches and leaves the rest', async () => {
    const opts = { freshMs: 60_000, maxStaleMs: 600_000, force: true };
    await swr('connectors:a', opts, load('a'));
    await swr('brain:b', opts, load('b'));
    invalidateSwr('connectors:');
    expect(lastSwr<string>('connectors:a')).toBeUndefined();
    expect(lastSwr<string>('brain:b')).toBe('b');
  });
});
