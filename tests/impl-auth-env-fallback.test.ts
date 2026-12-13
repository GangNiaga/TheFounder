/**
 * Where the password may live (impl follow-up).
 *
 * `readEnvLocal` (lib/creds.ts) reads the `.env.local` FILE only — it never
 * looks at `process.env`. On a host with an ephemeral filesystem (Vercel) the
 * operator sets GLADOS_PASSWORD_HASH / GLADOS_SESSION_SECRET as environment
 * variables, so the app ignored them and the login page kept claiming
 * "No password is set" while the operator believed production was protected.
 *
 * `readCredential` decides, in order: the file wins; an override
 * (GLADOS_ENV_LOCAL) or an existing file means the file IS the credential
 * store, so a missing key means "not set" (a boot-loaded copy of the file in
 * `process.env` must not resurrect a deleted password); only when there is no
 * operator file at all does the environment answer.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { PASSWORD_HASH_KEY, SESSION_SECRET_KEY, readAuthState, removePassword } from '@/lib/auth';
import { readCredential } from '@/lib/creds';

let dir = '';

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'glados-auth-env-'));
  vi.stubEnv('GLADOS_ENV_LOCAL', path.join(dir, '.env.local'));
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const writeFile = (lines: string) => fs.writeFileSync(path.join(dir, '.env.local'), lines);
const missing = () => path.join(dir, 'no-such-file.env');

describe('readCredential', () => {
  test('the file wins over the environment', () => {
    writeFile(`${PASSWORD_HASH_KEY}=file-hash\n`);
    expect(readCredential(PASSWORD_HASH_KEY, { filePath: path.join(dir, '.env.local'), env: { [PASSWORD_HASH_KEY]: 'env-hash' } })).toBe('file-hash');
  });

  test('with no operator file, the environment answers (ephemeral hosts)', () => {
    expect(readCredential(PASSWORD_HASH_KEY, { filePath: missing(), env: { [PASSWORD_HASH_KEY]: 'env-hash' } })).toBe('env-hash');
  });

  test('an override path means the file is the only store', () => {
    expect(readCredential(PASSWORD_HASH_KEY, { filePath: missing(), env: { [PASSWORD_HASH_KEY]: 'env-hash' }, fileOnly: true })).toBeUndefined();
  });

  test('an existing file without the key means "not set", not "look elsewhere"', () => {
    writeFile('SOMETHING_ELSE=1\n');
    expect(readCredential(PASSWORD_HASH_KEY, { filePath: path.join(dir, '.env.local'), env: { [PASSWORD_HASH_KEY]: 'env-hash' } })).toBeUndefined();
  });

  test('an empty value is not a credential', () => {
    expect(readCredential(PASSWORD_HASH_KEY, { filePath: missing(), env: { [PASSWORD_HASH_KEY]: '   ' } })).toBeUndefined();
  });
});

describe('auth state', () => {
  test('the environment is honoured when the file has no password', () => {
    // No override and no file on disk: the platform environment is the store.
    // The default path is pointed at this empty temp dir so the operator's own
    // .env.local is never read (and never touched).
    vi.stubEnv('GLADOS_ENV_LOCAL', undefined);
    vi.spyOn(process, 'cwd').mockReturnValue(dir);
    vi.stubEnv(PASSWORD_HASH_KEY, 'env-hash');
    vi.stubEnv(SESSION_SECRET_KEY, 'env-secret');

    const state = readAuthState();
    expect(state.configured).toBe(true);
    expect(state.passwordHash).toBe('env-hash');
    expect(state.sessionSecret).toBe('env-secret');
  });

  test('the file wins over the environment', () => {
    vi.stubEnv(PASSWORD_HASH_KEY, 'env-hash');
    vi.stubEnv(SESSION_SECRET_KEY, 'env-secret');
    writeFile(`${PASSWORD_HASH_KEY}=file-hash\n${SESSION_SECRET_KEY}=file-secret\n`);

    const state = readAuthState();
    expect(state.passwordHash).toBe('file-hash');
    expect(state.sessionSecret).toBe('file-secret');
  });

  test('nothing configured when neither side has a password', () => {
    vi.stubEnv(PASSWORD_HASH_KEY, '');
    vi.stubEnv(SESSION_SECRET_KEY, '');
    expect(readAuthState().configured).toBe(false);
  });

  test('removing the password clears the in-process copy so it cannot come back', () => {
    vi.stubEnv(PASSWORD_HASH_KEY, 'env-hash');
    vi.stubEnv(SESSION_SECRET_KEY, 'env-secret');
    writeFile(`${PASSWORD_HASH_KEY}=file-hash\n${SESSION_SECRET_KEY}=file-secret\n`);

    removePassword();
    expect(readAuthState().configured).toBe(false);
  });
});
