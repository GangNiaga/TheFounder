import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE, UNCONFIGURED_REMOTE_MESSAGE, decideGate, isOpenPath, parseTrustedHosts, requestOriginOf } from '@/lib/auth-gate';

/**
 * The gate. With a password set, nothing in GladOS is reachable without the
 * session cookie — pages and every /api route alike. With no password set
 * (a fresh download) the OS is open on this machine only; any non-loopback
 * Host gets a 503 that says how to set one. See lib/auth-gate.ts for the
 * decision table and lib/auth.ts for where the password lives.
 *
 * Next.js 16 calls this file Proxy and runs it on the Node.js runtime. The gate
 * still asks the node-side /api/auth/check whether a password exists and
 * whether this cookie is the current session secret, keeping one source of
 * truth for session verification. The answer is cached briefly per cookie. The
 * probe targets a platform-controlled origin (the Vercel deployment URL or the
 * local bind address), never the Host header the client sent, so a forged Host
 * cannot steer the check at another server.
 */

// Filming aliases (glados.com and the like) pointed at this machine in
// /etc/hosts. Read once when the Proxy module loads.
const TRUSTED_HOSTS = parseTrustedHosts(process.env.GLADOS_TRUSTED_HOSTS);

const TTL_MS = 10_000;
const CACHE_MAX = 500;
/** The shape of a real session cookie: 48 hex id + '.' + 32 hex signature
 *  (lib/auth.ts SESSION_ID_BYTES / SESSION_SIG_LEN). */
const SESSION_SHAPE = /^[0-9a-f]{48}\.[0-9a-f]{32}$/i;
/** One shared bucket for every request that presents no usable session cookie
 *  (signed out, junk value, absurdly long value). */
const ANON_CACHE_KEY = '\u0000anonymous';
const cache = new Map<string, { configured: boolean; authed: boolean; at: number }>();

/**
 * Cache key for the probe. A well-formed session cookie is its own key; every
 * other value collapses to one bucket. Without that, a client sending a fresh
 * random cookie per request forces a probe per request AND can fill the map to
 * evict real sessions. With it, junk cookies cost one probe per TTL in total.
 */
function cacheKey(cookie: string): string {
  return SESSION_SHAPE.test(cookie) ? `s:${cookie}` : ANON_CACHE_KEY;
}

function probeOrigin(req: NextRequest): string {
  // A Vercel function has no loopback listener for the app itself. VERCEL_URL
  // is a platform-provided deployment hostname (no scheme), so it is a trusted
  // probe target and cannot be steered by a forged client Host header.
  if (process.env.VERCEL === '1') {
    const deploymentUrl = (process.env.VERCEL_URL || '').trim();
    if (deploymentUrl) return `https://${deploymentUrl}`;
  }

  const host = (process.env.GLADOS_HOST || '127.0.0.1').trim();
  const bracketed = host.includes(':') && !host.startsWith('[') ? `[${host}]` : host;
  // 4100 is scripts/serve.mjs's default (it always exports PORT, so this is a
  // last resort). req.nextUrl.port is EMPTY on a default-port request (behind
  // a :80 redirect, say), and a wrong port here makes the probe fail, which
  // fails closed and bounces every page to /login.
  const port = (process.env.PORT || '').trim() || req.nextUrl.port || '4100';
  return `http://${bracketed}:${port}`;
}

async function authStatus(req: NextRequest): Promise<{ configured: boolean; authed: boolean }> {
  const cookie = req.cookies.get(SESSION_COOKIE)?.value ?? '';
  const now = Date.now();
  const key = cacheKey(cookie);
  const hit = cache.get(key);
  if (hit && now - hit.at < TTL_MS) return hit;

  try {
    const res = await fetch(`${probeOrigin(req)}/api/auth/check`, {
      headers: cookie ? { cookie: `${SESSION_COOKIE}=${encodeURIComponent(cookie)}` } : {},
      cache: 'no-store',
    });
    if (!res.ok) throw new Error(`check ${res.status}`);
    const body = (await res.json()) as { configured?: unknown; authed?: unknown };
    const result = { configured: body.configured === true, authed: body.authed === true, at: now };
    // Insertion order is recency order: re-set moves the key to the end, and a
    // full map evicts only the single oldest entry (never the whole map, which
    // a junk-cookie burst used to be able to trigger).
    cache.delete(key);
    if (cache.size >= CACHE_MAX) {
      const oldest = cache.keys().next();
      if (!oldest.done) cache.delete(oldest.value);
    }
    // Both outcomes are cached per cookie value for the short TTL. Signed-out
    // navigation is unaffected: logout clears the cookie, so the browser stops
    // presenting the value the cache is keyed on. A copied cookie keeps working
    // at most TTL_MS after logout; a true revoke is rotateSession (new secret).
    cache.set(key, result);
    return result;
  } catch {
    // Fail CLOSED: if the probe cannot answer, treat the host as locked.
    return { configured: true, authed: false };
  }
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (isOpenPath(pathname)) return NextResponse.next();

  // Self-hosted Next puts its internal host on req.nextUrl, so both the
  // loopback rule and the CSRF origin comparison read the real headers.
  const { hostname, origin: requestOrigin } = requestOriginOf(req.headers);
  const { configured, authed } = await authStatus(req);
  const decision = decideGate({
    pathname,
    method: req.method,
    hostname,
    origin: req.headers.get('origin'),
    requestOrigin,
    configured,
    authed,
    trustedHosts: TRUSTED_HOSTS,
  });

  switch (decision.kind) {
    case 'pass':
      return NextResponse.next();
    case 'cross-origin':
      return NextResponse.json({ error: 'cross-origin request refused' }, { status: 403 });
    case 'unauthorized-api':
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
    case 'unconfigured-remote': {
      const message = UNCONFIGURED_REMOTE_MESSAGE.replace('<port>', (process.env.PORT || '').trim() || req.nextUrl.port || '4100');
      if (pathname.startsWith('/api/')) return NextResponse.json({ error: message }, { status: 503 });
      return new NextResponse(
        `<!doctype html><meta charset="utf-8"><title>GladOS · no password set</title>` +
          `<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0b0c;color:#d7d7d9;font:14px/1.6 system-ui,sans-serif">` +
          `<main style="max-width:440px;padding:24px"><h1 style="font-size:15px;font-weight:600;margin:0 0 8px">GladOS is not reachable from here yet</h1>` +
          `<p style="margin:0;color:#9a9aa0">${message}</p></main>`,
        { status: 503, headers: { 'content-type': 'text/html; charset=utf-8' } },
      );
    }
    case 'redirect-login': {
      // Relative to the origin the browser used, not Next's internal host.
      const search = pathname === '/' ? '' : `?next=${encodeURIComponent(pathname)}`;
      return NextResponse.redirect(new URL(`/login${search}`, requestOrigin));
    }
  }
}

export const config = {
  // everything except Next internals and static files
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|webp|svg|ico|ttf|woff2?)$).*)'],
};
