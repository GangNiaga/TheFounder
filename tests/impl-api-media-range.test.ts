import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

/**
 * H-2 + L-5: the WhatsApp media route must honour Range requests without
 * reading the whole file into memory, must read a suffix range as "the last N
 * bytes" (not "from 0"), must cap a single response window, and must answer an
 * unsatisfiable range with 416 instead of bytes.
 *
 * The route cannot find a real WhatsApp container on this platform, so the
 * connector module is mocked to point at a temp "media root".
 */
const state = vi.hoisted(() => ({ root: '' }));

vi.mock('@/lib/connectors/whatsapp', () => ({
  resolveChatDb: () => '/fake/ChatStorage.sqlite',
  mediaRootFor: () => state.root,
}));

const TEN = Buffer.from('0123456789');
const BIG_BYTES = 5 * 1024 * 1024;
const MAX_CHUNK = 4 * 1024 * 1024;

let dir = '';
let GET: (req: Request) => Promise<Response>;

beforeAll(async () => {
  dir = mkdtempSync(path.join(tmpdir(), 'wa-media-'));
  state.root = dir;
  writeFileSync(path.join(dir, 'ten.bin'), TEN);
  writeFileSync(path.join(dir, 'big.bin'), Buffer.alloc(BIG_BYTES, 7));
  ({ GET } = await import('@/app/api/whatsapp/media/route'));
});

afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

const get = (query: string, range?: string) =>
  GET(new Request(`http://test/api/whatsapp/media?${query}`, range ? { headers: { range } } : undefined));

describe('GET /api/whatsapp/media — range handling', () => {
  test('suffix range bytes=-3 returns the LAST three bytes, not the first three', async () => {
    const res = await get('f=ten.bin', 'bytes=-3');
    expect(res.status).toBe(206);
    expect(res.headers.get('content-range')).toBe('bytes 7-9/10');
    expect(res.headers.get('content-length')).toBe('3');
    expect(Buffer.from(await res.arrayBuffer()).toString()).toBe('789');
  });

  test('open range bytes=0- returns the whole small file', async () => {
    const res = await get('f=ten.bin', 'bytes=0-');
    expect(res.status).toBe(206);
    expect(res.headers.get('content-length')).toBe('10');
    expect(Buffer.from(await res.arrayBuffer()).equals(TEN)).toBe(true);
  });

  test('explicit closed range returns exactly that window', async () => {
    const res = await get('f=ten.bin', 'bytes=2-4');
    expect(res.status).toBe(206);
    expect(res.headers.get('content-range')).toBe('bytes 2-4/10');
    expect(Buffer.from(await res.arrayBuffer()).toString()).toBe('234');
  });

  test('a whole-file window is capped instead of buffering the file', async () => {
    const res = await get('f=big.bin', 'bytes=0-');
    expect(res.status).toBe(206);
    expect(res.headers.get('content-range')).toBe(`bytes 0-${MAX_CHUNK - 1}/${BIG_BYTES}`);
    expect(res.headers.get('content-length')).toBe(String(MAX_CHUNK));
    const body = await res.arrayBuffer();
    expect(body.byteLength).toBe(MAX_CHUNK);
  });

  test('an unsatisfiable range answers 416 with the size, never bytes', async () => {
    const res = await get('f=ten.bin', 'bytes=100-200');
    expect(res.status).toBe(416);
    expect(res.headers.get('content-range')).toBe('bytes */10');
    expect((await res.arrayBuffer()).byteLength).toBe(0);
  });

  test('no Range header returns the whole file with Accept-Ranges', async () => {
    const res = await get('f=ten.bin');
    expect(res.status).toBe(200);
    expect(res.headers.get('accept-ranges')).toBe('bytes');
    expect(res.headers.get('content-length')).toBe('10');
    expect(Buffer.from(await res.arrayBuffer()).equals(TEN)).toBe(true);
  });

  test('a malformed Range falls back to the full body', async () => {
    const res = await get('f=ten.bin', 'bytes=nonsense');
    expect(res.status).toBe(200);
    expect(Buffer.from(await res.arrayBuffer()).equals(TEN)).toBe(true);
  });

  test('path traversal is rejected before any read', async () => {
    const res = await get('f=..%2Ften.bin');
    expect(res.status).toBe(400);
  });

  test('a missing file is a 404, not a crash', async () => {
    const res = await get('f=nope.bin');
    expect(res.status).toBe(404);
  });
});
