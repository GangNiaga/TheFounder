import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { BRAIN_SWR_PREFIX, CONNECTORS_SWR_PREFIX, invalidateSwr } from '@/lib/swr';

/**
 * Credential resolution for connectors. the operator's keys already live in
 * canonical locations around the machine (~/.config/social/.env,
 * knowledge/.env.agents, ~/.config/mcp.json, project .env files). Connectors
 * resolve from process.env first, then fall back to those files at runtime —
 * no secrets are ever copied into this repo.
 */

export function parseEnvFile(content: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const raw of content.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const stripped = line.startsWith('export ') ? line.slice(7) : line;
    const eq = stripped.indexOf('=');
    if (eq <= 0) continue;
    const key = stripped.slice(0, eq).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;
    let value = stripped.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
      (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
    ) {
      value = value.slice(1, -1);
    }
    out[key] = value;
  }
  return out;
}

export function extractMcpEnvKey(claudeJson: unknown, server: string, key: string): string | undefined {
  const servers = (claudeJson as { mcpServers?: Record<string, { env?: Record<string, string> }> })
    ?.mcpServers;
  return servers?.[server]?.env?.[key];
}

const HOME = os.homedir();

export const CRED_FILES = {
  socialMedia: path.join(HOME, '.config/social', '.env'),
  agentsEnv: path.join(HOME, 'knowledge', '.env.agents'),
  arcads: path.join(HOME, 'Projects', 'arcads-agent-skills', '.env'),
  /** the arcads-claude-code reference project keeps the same key; read when the skills file is absent */
  arcadsReference: path.join(HOME, 'Desktop', 'PROJECTS', 'arcads-claude-code', '.env'),
  claudeJson: path.join(HOME, '.config/mcp.json'),
};

function readEnvFileSafe(filePath: string): Record<string, string> {
  try {
    return parseEnvFile(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return {};
  }
}

/* ---- .env.local as a live store (the Connections board's connect flow) ----
 * Next only loads .env.local into process.env at boot; the connect flow needs
 * a paste to take effect immediately. So .env.local is ALSO read fresh at
 * call time, and it outranks process.env (the file is what booted the process,
 * so a fresh read is never staler than boot). GLADOS_ENV_LOCAL overrides
 * the path for tests. */

export function envLocalPath(): string {
  return process.env.GLADOS_ENV_LOCAL ?? path.join(process.cwd(), '.env.local');
}

export function readEnvLocal(): Record<string, string> {
  return readEnvFileSafe(envLocalPath());
}

/**
 * A credential that may live in the operator's `.env.local` OR in the platform
 * environment (Vercel, Docker, systemd).
 *
 * Rules, in order:
 *   1. the file wins — it is what booted the process and the UI writes it live;
 *   2. an explicit override (`GLADOS_ENV_LOCAL`) or an existing file means the
 *      file IS the credential store, so a missing key means "not set". This
 *      keeps a boot-loaded copy of the file (Next loads `.env.local` into
 *      `process.env`) from resurrecting a password the operator just deleted;
 *   3. only when there is no operator file at all (an ephemeral host, where
 *      the filesystem cannot keep `.env.local`) does the environment answer.
 */
export function readCredential(
  key: string,
  opts: { filePath?: string; env?: Record<string, string | undefined>; fileOnly?: boolean } = {},
): string | undefined {
  const env = opts.env ?? process.env;
  const filePath = opts.filePath ?? envLocalPath();
  const fileOnly = opts.fileOnly ?? Boolean(env.GLADOS_ENV_LOCAL);
  const fromFile = readEnvFileSafe(filePath)[key]?.trim();
  if (fromFile) return fromFile;
  if (fileOnly) return undefined;
  if (fs.existsSync(filePath)) return undefined;
  return env[key]?.trim() || undefined;
}

/* ---- durable, serialised, atomic writes to .env.local --------------------
 * Three hazards, all fixed here rather than at each caller:
 *
 *   1. Torn write   — writeFileSync over the live file leaves it truncated if
 *      the process dies mid-write (OOM, deploy). We write a temp file in the
 *      SAME directory, fsync it, then renameSync over the target. rename is
 *      atomic (MoveFileExW on Windows, rename(2) on POSIX), so a reader sees
 *      either the old file or the new one, never half of each.
 *   2. Lost update  — two writers (an OAuth callback and the Settings form, or
 *      the app and `next dev` on the same checkout) read the same snapshot and
 *      the second write drops the first's line. A short-lived lock file
 *      (O_CREAT|O_EXCL) serialises writers across processes; it is best-effort
 *      and never blocks for long, so a stale lock cannot wedge the server.
 *   3. Key injection — a key or value carrying `\n` corrupts the file. The name
 *      and value are validated in ONE place, used by every writer.
 */

const ENV_NAME_RE = /^[A-Z_][A-Z0-9_]*$/;
const LOCK_STALE_MS = 5_000;
const LOCK_TRIES = 100;
const LOCK_SPIN_MS = 2;
const RENAME_TRIES = 3;

function assertEnvName(name: string): string {
  if (!ENV_NAME_RE.test(name)) throw new Error(`invalid env var name: ${name}`);
  return name;
}

function assertEnvValue(value: string): string {
  if (/[\r\n]/.test(value)) throw new Error('value must be a single line');
  return value;
}

function sleepSync(ms: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

/** Best-effort cross-process mutex on `<file>.lock`. Fails OPEN: if the lock
 *  cannot be taken in ~200 ms the write still happens atomically (never torn),
 *  it just might race another writer for a few milliseconds. */
function withEnvFileLock<T>(file: string, fn: () => T): T {
  const dir = path.dirname(file);
  const lock = `${file}.lock`;
  let held = false;
  try {
    fs.mkdirSync(dir, { recursive: true });
  } catch {
    /* the atomic write below surfaces a real permission problem */
  }
  for (let i = 0; i < LOCK_TRIES; i += 1) {
    try {
      fs.closeSync(fs.openSync(lock, 'wx', 0o600));
      held = true;
      break;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'EEXIST') break;
      try {
        // A writer killed mid-write leaves the lock behind; age it out.
        if (Date.now() - fs.statSync(lock).mtimeMs > LOCK_STALE_MS) {
          fs.unlinkSync(lock);
          continue;
        }
      } catch {
        continue; // it vanished between open and stat: retry immediately
      }
      sleepSync(LOCK_SPIN_MS);
    }
  }
  try {
    return fn();
  } finally {
    if (held) {
      try {
        fs.unlinkSync(lock);
      } catch {
        /* already gone */
      }
    }
  }
}

let tmpSeq = 0;

/** Write `content` to `file` atomically: temp file in the same directory at
 *  0o600, fsync, then rename over the target. */
function writeEnvFileAtomic(file: string, content: string): void {
  const dir = path.dirname(file);
  fs.mkdirSync(dir, { recursive: true });
  tmpSeq += 1;
  const tmp = path.join(dir, `.${path.basename(file)}.${process.pid}.${tmpSeq}.tmp`);
  let fd: number | null = null;
  try {
    fd = fs.openSync(tmp, 'w', 0o600);
    fs.writeSync(fd, content);
    fs.fsyncSync(fd);
    fs.closeSync(fd);
    fd = null;
    try {
      fs.chmodSync(tmp, 0o600);
    } catch {
      /* already 0o600 on the platforms that honour it */
    }
    for (let attempt = 0; ; attempt += 1) {
      try {
        fs.renameSync(tmp, file);
        return;
      } catch (err) {
        // Windows can hold a transient handle on the target (AV, an open reader).
        const code = (err as NodeJS.ErrnoException).code;
        if (attempt + 1 >= RENAME_TRIES || !['EPERM', 'EBUSY', 'EACCES'].includes(code ?? '')) throw err;
        sleepSync(20);
      }
    }
  } catch (err) {
    if (fd !== null) {
      try {
        fs.closeSync(fd);
      } catch {
        /* nothing left to close */
      }
    }
    try {
      fs.unlinkSync(tmp);
    } catch {
      /* the temp file was never created or already renamed */
    }
    throw err;
  }
}

/** Lines of the file; [] when it does not exist yet. Any other read failure
 *  throws rather than pretending the file is empty (that would silently drop
 *  every existing key on the next write). */
function readEnvLines(file: string): string[] {
  let raw: string;
  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw err;
  }
  return raw.length > 0 ? raw.split('\n') : [];
}

function keyOfLine(line: string): string {
  return line.trim().replace(/^export /, '').split('=')[0]?.trim() ?? '';
}

/**
 * Update or append KEY=value lines, preserving every unrelated line verbatim.
 *
 * Two call shapes, one implementation (M-1: lib/keys.ts re-exports this):
 *   upsertEnvLocal({ KEY: 'value' })                  → the GLADOS_ENV_LOCAL file
 *   upsertEnvLocal('/path/to/file', 'KEY', 'value')   → an explicit file
 */
export function upsertEnvLocal(values: Record<string, string>): void;
export function upsertEnvLocal(filePath: string, key: string, value: string): void;
export function upsertEnvLocal(valuesOrPath: Record<string, string> | string, key?: string, value?: string): void {
  const explicit = typeof valuesOrPath === 'string';
  const file = explicit ? valuesOrPath : envLocalPath();
  const pairs: [string, string][] = explicit
    ? [[assertEnvName(key ?? ''), assertEnvValue(value ?? '')]]
    : Object.entries(valuesOrPath).map(([k, v]) => [assertEnvName(k), assertEnvValue(v)]);

  withEnvFileLock(file, () => {
    const pending = new Map(pairs);
    const next = readEnvLines(file).map((line) => {
      const name = keyOfLine(line);
      if (name && pending.has(name)) {
        const v = pending.get(name)!;
        pending.delete(name);
        return `${name}=${v}`;
      }
      return line;
    });
    while (next.length > 0 && next[next.length - 1] === '') next.pop();
    for (const [name, v] of pending) next.push(`${name}=${v}`);
    writeEnvFileAtomic(file, next.join('\n') + '\n');
  });

  // A key changed: the next render checks connectors (and the brain) for real (lib/swr.ts).
  invalidateSwr(CONNECTORS_SWR_PREFIX);
  invalidateSwr(BRAIN_SWR_PREFIX);
}

/** Drop the named keys; every other line stays byte-identical. */
export function removeEnvLocal(keys: string[]): void {
  const file = envLocalPath();
  withEnvFileLock(file, () => {
    let lines: string[];
    try {
      lines = readEnvLines(file);
    } catch {
      return; // unreadable: delete nothing rather than truncate the file
    }
    if (lines.length === 0 && !fs.existsSync(file)) return; // nothing to remove
    const drop = new Set(keys);
    const next = lines.filter((line) => !drop.has(keyOfLine(line)));
    writeEnvFileAtomic(file, next.join('\n'));
  });
  invalidateSwr(CONNECTORS_SWR_PREFIX);
  invalidateSwr(BRAIN_SWR_PREFIX);
}

/** process.env with a fresh .env.local overlay — hand this to connectors that
 *  take an env record so a just-pasted key connects without a restart. */
export function runtimeEnv(): Record<string, string | undefined> {
  return { ...process.env, ...readEnvLocal() };
}

/** Fresh .env.local first, then process.env, then each env file in order.
 *  A key that is PRESENT but blank (`KEY=` in .env.local, or an empty string
 *  in process.env) is a deliberate "unset": resolution stops there and returns
 *  undefined instead of falling through to the machine credential files. That
 *  is how an operator disables a connector without deleting a shared file. */
export function resolveCred(name: string, files: string[]): string | undefined {
  const local = readEnvLocal();
  if (Object.prototype.hasOwnProperty.call(local, name)) return local[name].trim() ? local[name] : undefined;
  const fromEnv = process.env[name];
  if (fromEnv !== undefined) return fromEnv.trim() ? fromEnv : undefined;
  for (const file of files) {
    const value = readEnvFileSafe(file)[name];
    if (value) return value;
  }
  return undefined;
}

/**
 * A key whose canonical home is an MCP registration in ~/.config/mcp.json (Attio, ManyChat).
 * Same order and the same blank rule as resolveCred: .env.local, then process.env, and a key that is
 * present there but blank is a deliberate unset (a masked env file during an audit, or an operator
 * disabling the connector), so it never falls through to the MCP file (founderos-ui SPEC O12).
 */
function resolveMcpKey(name: string, server: string): string | undefined {
  const local = readEnvLocal();
  if (Object.prototype.hasOwnProperty.call(local, name)) return local[name].trim() ? local[name] : undefined;
  const fromEnv = process.env[name];
  if (fromEnv !== undefined) return fromEnv.trim() ? fromEnv : undefined;
  try {
    const claudeJson = JSON.parse(fs.readFileSync(CRED_FILES.claudeJson, 'utf8'));
    return extractMcpEnvKey(claudeJson, server, name) || undefined;
  } catch {
    return undefined;
  }
}

/** Attio's key: .env.local / process.env, else the attio MCP registration (resolveMcpKey). */
export function resolveAttioKey(): string | undefined {
  return resolveMcpKey('ATTIO_API_KEY', 'attio');
}

/** ManyChat's key lives in ~/.config/mcp.json (the manychat MCP registration),
 *  same reuse pattern as Attio. .env.local / process.env still win. */
export function resolveManychatKey(): string | undefined {
  return resolveMcpKey('MANYCHAT_API_KEY', 'manychat');
}

/** An absolute http(s) URL, or null. Anything else (empty, relative,
 *  javascript:, malformed) is treated as unset, so a link built from config
 *  can never reload the page or run script. */
export function safeHttpUrl(raw: string | null | undefined): string | null {
  const value = raw?.trim();
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null;
  } catch {
    return null;
  }
}

/** bdpilot's Telegram approval bot link (SPEC S02 FR-B7, H5). Null when
 *  BDPILOT_BOT_URL is unset or not an http(s) URL: /brand-deals then hides
 *  the link instead of rendering a dead one. Fresh .env.local wins, as for
 *  every other key. */
export function resolveBdpilotBotUrl(): string | null {
  return safeHttpUrl(readEnvLocal().BDPILOT_BOT_URL || process.env.BDPILOT_BOT_URL);
}
