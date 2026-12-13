/**
 * Auth for the three push endpoints other machines call (FounderOS merge):
 *
 *   POST /api/trading/snapshot   TRADING_PUSH_TOKEN   (the Markets agent)
 *   POST /api/usage/push         USAGE_PUSH_TOKEN     (another machine's usage reader)
 *   POST /api/plaud/ingest       PLAUD_INGEST_TOKEN   (Plaud webhook / relay)
 *
 * A pushing machine cannot hold the operator's session cookie, so the
 * middleware lets exactly these paths through (lib/auth-gate.ts TOKEN_PATHS)
 * and this check runs in the route instead. It fails closed:
 *
 *   1. `Authorization: Bearer <token>` (or `x-glados-token`) equal to the
 *      configured token → allowed. Compared in constant time.
 *   2. otherwise the request is judged by the SAME decision table as the
 *      middleware (decideAccess): with a password set it needs the session
 *      cookie; with none it must come from loopback. Cross-origin writes are
 *      refused either way. No second copy of the loopback rule to drift.
 *
 * So an unset token never means "open": it means "operator session only".
 */
import { SESSION_COOKIE, decideAccess, requestOriginOf } from '@/lib/auth-gate';
import { cookieFromHeader, isConfigured, sessionIsValid, sameSecret } from '@/lib/auth';
import { resolveCred } from '@/lib/creds';

export type PushTokenKey = 'TRADING_PUSH_TOKEN' | 'USAGE_PUSH_TOKEN' | 'PLAUD_INGEST_TOKEN';

export type PushAuth = { ok: true; via: 'token' | 'session' } | { ok: false; status: 401 | 403; error: string };

function presentedToken(req: Request): string | null {
  const auth = req.headers.get('authorization') ?? '';
  const m = auth.match(/^Bearer\s+(.+)$/i);
  if (m) return m[1].trim();
  const alt = req.headers.get('x-glados-token');
  return alt ? alt.trim() : null;
}

export function pushTokenConfigured(key: PushTokenKey): boolean {
  return Boolean(resolveCred(key, [])?.trim());
}

function pathnameOf(req: Request): string {
  try {
    return new URL(req.url).pathname || '/api';
  } catch {
    return '/api';
  }
}

/**
 * The request headers as requestOriginOf() reads them, with the URL's own host
 * as the last resort. A real server always sends Host, but an in-process
 * Request (a test, a script, an internal fetch) may not: falling back to
 * `new URL(req.url).host` keeps the loopback rule judging the address the
 * caller actually targeted instead of treating a missing header as a remote.
 */
function hostHeaders(req: Request): { get(name: string): string | null } {
  return {
    get(name: string): string | null {
      const value = req.headers.get(name);
      if (value !== null) return value;
      if (name === 'host') {
        try {
          return new URL(req.url).host;
        } catch {
          return null;
        }
      }
      return null;
    },
  };
}

export function authorizePush(req: Request, key: PushTokenKey): PushAuth {
  const presented = presentedToken(req);
  const expected = resolveCred(key, [])?.trim();
  if (presented) {
    if (expected && sameSecret(presented, expected)) return { ok: true, via: 'token' };
    return { ok: false, status: 401, error: 'push token rejected' };
  }

  // No token: the operator's own browser or a loopback script. Same table the
  // middleware uses (decideAccess, not decideGate: this path IS open to the
  // gate, so asking isOpenPath would always say "pass").
  const cookie = cookieFromHeader(req.headers.get('cookie'), SESSION_COOKIE);
  const { hostname, origin: requestOrigin } = requestOriginOf(hostHeaders(req));
  const decision = decideAccess({
    pathname: pathnameOf(req),
    method: req.method,
    hostname,
    origin: req.headers.get('origin'),
    requestOrigin,
    configured: isConfigured(),
    authed: sessionIsValid(cookie),
  });

  switch (decision.kind) {
    case 'pass':
      return { ok: true, via: 'session' };
    case 'cross-origin':
      return { ok: false, status: 403, error: 'cross-origin push refused' };
    default:
      return { ok: false, status: 401, error: `send Authorization: Bearer <${key}>` };
  }
}
