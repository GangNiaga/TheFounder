import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { readCredential, removeEnvLocal, upsertEnvLocal } from '@/lib/creds';

/**
 * Operator password + session secret. Both live in `.env.local` on the host,
 * written by the app from Setup → Security, never in git:
 *
 *   GLADOS_PASSWORD_HASH   scrypt:<N>:<r>:<p>:<salt hex>:<key hex>
 *   GLADOS_SESSION_SECRET  64 hex chars; the value the session cookie carries
 *
 * `.env.local` is read fresh on every call (lib/creds), so a password set in
 * the UI takes effect without a restart. The session secret rotates whenever
 * the password is set or changed, which signs every other device out.
 *
 * On a host that cannot keep a file (Vercel), the same two keys are read from
 * the environment instead — `readCredential` (lib/creds) decides when the
 * environment may answer, so a local install is never affected by a stale
 * boot-loaded copy.
 *
 * Forgot the password: delete the GLADOS_PASSWORD_HASH line from .env.local,
 * restart, and set a new one from the machine the app runs on.
 */

export const PASSWORD_HASH_KEY = 'GLADOS_PASSWORD_HASH';
export const SESSION_SECRET_KEY = 'GLADOS_SESSION_SECRET';
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 512;

// ':' as the separator on purpose: Next's env loader expands `$WORD`, and a
// `$`-delimited hash would come through process.env mangled.
const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 32 } as const;
const MAX_N = 1 << 20;

/**
 * Stateless sessions: the cookie carries `<random id>.<hmac(id, sessionSecret)>`.
 * Verified without server state, so sessions survive Next.js route recompiles
 * and server restarts; rotating the secret signs out every device at once.
 * The secret itself never travels in the cookie.
 */
const SESSION_ID_BYTES = 24;
const SESSION_SIG_LEN = 32;

function sessionSignature(sessionId: string, secret: string): string {
  return createHmac('sha256', secret).update(sessionId).digest('hex').slice(0, SESSION_SIG_LEN);
}

export function newSessionCookieValue(): string {
  const id = randomBytes(SESSION_ID_BYTES).toString('hex');
  return `${id}.${sessionSignature(id, readAuthState().sessionSecret ?? '')}`;
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const key = scryptSync(password, salt, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p });
  return ['scrypt', SCRYPT.N, SCRYPT.r, SCRYPT.p, salt.toString('hex'), key.toString('hex')].join(':');
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
  const [, nRaw, rRaw, pRaw, saltHex, keyHex] = parts;
  const N = Number(nRaw);
  const r = Number(rRaw);
  const p = Number(pRaw);
  const hex = /^[0-9a-f]+$/i;
  if (![N, r, p].every((v) => Number.isInteger(v) && v > 0) || N > MAX_N) return false;
  if (!hex.test(saltHex) || !hex.test(keyHex) || keyHex.length % 2 !== 0) return false;
  const expected = Buffer.from(keyHex, 'hex');
  let actual: Buffer;
  try {
    actual = scryptSync(password, Buffer.from(saltHex, 'hex'), expected.length, { N, r, p });
  } catch {
    return false;
  }
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** Constant-time compare so a secret cannot be guessed a character at a time. */
export function sameSecret(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

export type AuthState = { configured: boolean; passwordHash?: string; sessionSecret?: string };

export function readAuthState(): AuthState {
  // The operator's file first, the platform environment second (lib/creds
  // decides when the environment may answer — on an ephemeral host such as
  // Vercel the file cannot exist, so GLADOS_PASSWORD_HASH /
  // GLADOS_SESSION_SECRET set as env vars are what protect the install).
  const passwordHash = readCredential(PASSWORD_HASH_KEY);
  const sessionSecret = readCredential(SESSION_SECRET_KEY);
  return { configured: Boolean(passwordHash && sessionSecret), passwordHash, sessionSecret };
}

export function isConfigured(): boolean {
  return readAuthState().configured;
}

export function sessionIsValid(cookie: string | undefined | null): boolean {
  const { configured, sessionSecret } = readAuthState();
  if (!configured || !cookie || !sessionSecret) return false;
  const dot = cookie.lastIndexOf('.');
  if (dot <= 0) return false;
  const id = cookie.slice(0, dot);
  const sig = cookie.slice(dot + 1);
  const expected = sessionSignature(id, sessionSecret);
  return sig.length === expected.length && sameSecret(sig, expected);
}

export function checkPassword(password: string): boolean {
  const { configured, passwordHash } = readAuthState();
  return configured && !!passwordHash && verifyPassword(password, passwordHash);
}

/** Null when acceptable, otherwise the message to show the operator. */
export function passwordShapeError(password: unknown): string | null {
  if (typeof password !== 'string') return 'password must be text';
  if (password.length < MIN_PASSWORD_LENGTH) return `password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  if (password.length > MAX_PASSWORD_LENGTH) return `password must be at most ${MAX_PASSWORD_LENGTH} characters`;
  if (password.trim() !== password) return 'password cannot start or end with whitespace';
  if (/[\r\n]/.test(password)) return 'password cannot contain line breaks';
  return null;
}

function newSecret(): string {
  return randomBytes(32).toString('hex');
}

/** Write a new hash and a fresh session secret. Returns the secret to put in
 *  the caller's cookie so this device stays signed in. */
export function setPassword(password: string): string {
  const secret = newSecret();
  const hash = hashPassword(password);
  upsertEnvLocal({ [PASSWORD_HASH_KEY]: hash, [SESSION_SECRET_KEY]: secret });
  // Keep the running process in step with the file: Next loads .env.local into
  // process.env at boot, so without this the old values linger in memory.
  process.env[PASSWORD_HASH_KEY] = hash;
  process.env[SESSION_SECRET_KEY] = secret;
  return secret;
}

/** New session secret, same password: every other device is signed out. */
export function rotateSession(): string {
  const secret = newSecret();
  upsertEnvLocal({ [SESSION_SECRET_KEY]: secret });
  process.env[SESSION_SECRET_KEY] = secret;
  return secret;
}

export function removePassword(): void {
  removeEnvLocal([PASSWORD_HASH_KEY, SESSION_SECRET_KEY]);
  // Clear the in-process copies too, or the environment fallback in
  // readAuthState would resurrect the password that was just deleted.
  delete process.env[PASSWORD_HASH_KEY];
  delete process.env[SESSION_SECRET_KEY];
}

export function sessionCookieOptions(secure?: boolean) {
  return {
    httpOnly: true, // JavaScript on the page can never read it
    sameSite: 'lax' as const, // not sent on cross-site POSTs → blocks CSRF
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
    secure: secure === true, // only over HTTPS; plain http on localhost still works
  };
}

/* ---- online-guessing throttle: a handful of tries per minute per client ---- */

const attempts = new Map<string, { n: number; at: number }>();
const WINDOW_MS = 60_000;
const MAX_TRIES = 8;
const MAX_KEYS = 10_000;
const GLOBAL_BUCKET = '__global__';

function trustProxy(): boolean {
  return process.env.GLADOS_TRUST_PROXY === '1';
}

/** Which credential surface a request is guessing against. Every throttle
 *  bucket is namespaced by this, so a flood on /api/auth/login cannot exhaust
 *  the budget for /api/auth/password (or vice versa). Derived from the request
 *  itself, so every caller gets the separation without changing its code. */
function throttleScope(req: Request): string {
  try {
    const { pathname } = new URL(req.url);
    return pathname.startsWith('/api/') ? pathname : '/api';
  } catch {
    return '/api';
  }
}

/**
 * Throttle bucket for a client: `<route>|<client>`.
 *
 * The client half is the real source when GLADOS_TRUST_PROXY=1 forwards an
 * X-Forwarded-For, otherwise the literal 'local' (a plain `next start` route
 * does not expose the socket address). The route half is what keeps one global
 * bucket from covering both sign-in and password recovery: eight bad logins
 * lock the login route only, and an operator can still change the password.
 */
export function clientKey(req: Request, purpose?: string): string {
  let who = 'local';
  if (trustProxy()) {
    const xff = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
    if (xff) who = xff;
  }
  return `${purpose ?? throttleScope(req)}|${who}`;
}

export function throttled(key: string, now = Date.now()): boolean {
  evictExpired(now);
  const rec = attempts.get(key);
  return !!rec && now - rec.at < WINDOW_MS && rec.n >= MAX_TRIES;
}

export function recordFailure(key: string, now = Date.now()): void {
  evictExpired(now);
  if (attempts.size >= MAX_KEYS && !attempts.has(key)) key = GLOBAL_BUCKET;
  const rec = attempts.get(key);
  attempts.set(key, rec && now - rec.at < WINDOW_MS ? { n: rec.n + 1, at: rec.at } : { n: 1, at: now });
}

export function clearFailures(key: string): void {
  attempts.delete(key);
}

/** For tests. */
export function resetThrottle(): void {
  attempts.clear();
}

function evictExpired(now: number): void {
  for (const [k, rec] of attempts) {
    if (now - rec.at >= WINDOW_MS) attempts.delete(k);
  }
}

export function cookieFromHeader(header: string | null, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    if (part.slice(0, eq).trim() === name) return decodeURIComponent(part.slice(eq + 1).trim());
  }
  return undefined;
}
