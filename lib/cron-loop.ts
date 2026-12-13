import { SESSION_COOKIE } from '@/lib/auth-gate';
import { isConfigured, newSessionCookieValue } from '@/lib/auth';

/**
 * The 60-second cron tick, ported from the 2026-10-06 parts bin.
 * instrumentation.ts imports this only on the node runtime, and only when
 * GLADOS_CRON=1 at boot; the tick route checks the switch again on every call.
 *
 * It POSTs /api/cron/tick over loopback rather than importing the runner, so
 * jobs run in the same module graph as every other route (one db handle).
 *
 * With an operator password set, the middleware wants a session cookie — a
 * real one, `<id>.<hmac(id, secret)>`, not the secret itself (lib/auth.ts
 * sessionIsValid rejects a bare secret: it has no dot). So the header is minted
 * with newSessionCookieValue(), which signs a fresh id with the secret read
 * fresh from .env.local. That also fixes "a password set after boot": the tick
 * picks the new secret up on the next tick instead of needing a restart.
 *
 * node:crypto arrives transitively via lib/auth. instrumentation.ts imports
 * this module inside its `NEXT_RUNTIME === 'nodejs'` branch, which the bundler
 * dead-code-eliminates for the edge compilation, so the edge bundle never
 * traces it (the same reason the demo/warm imports there are dynamic).
 */
export function cronBootEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return env.GLADOS_CRON === '1';
}

/** Cookie header for the self-tick: `{}` on an open (no-password) install,
 *  which the gate allows from loopback anyway; a signed session otherwise. */
export function tickHeaders(): Record<string, string> {
  if (!isConfigured()) return {};
  return { cookie: `${SESSION_COOKIE}=${encodeURIComponent(newSessionCookieValue())}` };
}

let started = false;

export function startCronLoop(): void {
  if (started || !cronBootEnabled()) return;
  started = true;
  const port = (process.env.PORT || '').trim() || '4100';
  const url = `http://127.0.0.1:${port}/api/cron/tick`;
  let busy = false;

  const tick = async () => {
    if (busy) return; // a slow job is still running; the next tick catches up
    busy = true;
    try {
      const res = await fetch(url, { method: 'POST', headers: tickHeaders() });
      if (!res.ok) {
        console.warn(`[cron] tick answered ${res.status}${res.status === 401 ? ' (no valid operator session: is a password set in Setup → Security?)' : ''}`);
        return;
      }
      const body = (await res.json()) as { ran?: { cronId: string; ok: boolean; summary: string }[] };
      for (const r of body.ran ?? []) console.log(`[cron] ${r.cronId} ${r.ok ? 'ok' : 'FAILED'}: ${r.summary.slice(0, 200)}`);
    } catch (err) {
      console.warn('[cron] tick failed:', err instanceof Error ? err.message : err);
    } finally {
      busy = false;
    }
  };

  setTimeout(tick, 30_000).unref?.();
  setInterval(tick, 60_000).unref?.();
  console.log('[cron] runner on (GLADOS_CRON=1), ticking every 60s');
}
