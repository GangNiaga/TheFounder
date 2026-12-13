import { describe, expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * M-4: every response carries conservative hardening headers, and the build
 * stops advertising `X-Powered-By: Next.js`.
 *
 * L-1: the root layout reads the appearance once per render, not once per
 * consumer (the double `await getAppearance()` parsed the cookie twice).
 */
describe('next.config.mjs response hardening', () => {
  test('disables the framework fingerprint', async () => {
    const { default: config } = await import('@/next.config.mjs');
    expect(config.poweredByHeader).toBe(false);
  });

  test('ships nosniff, frame denial, referrer and permissions policy on every path', async () => {
    const { default: config } = await import('@/next.config.mjs');
    const headers = config.headers;
    expect(headers).toBeTypeOf('function');
    const entries = await headers!();
    const all = entries.find((e) => e.source === '/:path*');
    expect(all).toBeTruthy();
    const byKey = Object.fromEntries(
      (all!.headers as { key: string; value: string }[]).map((h) => [h.key.toLowerCase(), h.value]),
    );
    expect(byKey['x-frame-options']).toBe('DENY');
    expect(byKey['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(byKey['x-content-type-options']).toBe('nosniff');
    expect(byKey['referrer-policy']).toBe('same-origin');
    expect(byKey['permissions-policy']).toContain('camera=()');
    // Deliberately not a script-src CSP yet (inline scripts in the layout).
    expect(byKey['content-security-policy']).not.toContain('script-src');
  });
});

describe('app/layout.tsx appearance read', () => {
  const layout = readFileSync(path.join(process.cwd(), 'app/layout.tsx'), 'utf8');

  test('reads the appearance exactly once', () => {
    expect(layout.match(/await getAppearance\(\)/g) ?? []).toHaveLength(1);
    expect(layout).toContain('const appearance = await getAppearance();');
  });

  test('memoises the palette build so it does not open SQLite per consumer', () => {
    expect(layout).toMatch(/const commandsFor = cache\(/);
    expect(layout).toContain('commandsFor(off.join(COMMAND_KEY_SEP))');
  });
});
