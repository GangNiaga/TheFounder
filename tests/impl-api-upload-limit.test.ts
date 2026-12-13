import { afterEach, describe, expect, test } from 'vitest';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

/**
 * M-6: the content upload route must refuse an oversize body from its declared
 * Content-Length, before `formData()` buffers the whole multipart envelope, and
 * must stream the parsed File to disk rather than copy it through a Buffer.
 */

const cleanup: string[] = [];
const prevStore = process.env.CONTENT_UPLOADS_PATH;
const prevDir = process.env.CONTENT_UPLOADS_DIR;

function tempPaths() {
  const dir = mkdtempSync(path.join(tmpdir(), 'impl-upload-'));
  cleanup.push(dir);
  return { storeFile: path.join(dir, 'uploads.json'), uploadsDir: path.join(dir, 'files') };
}

afterEach(() => {
  if (prevStore === undefined) delete process.env.CONTENT_UPLOADS_PATH;
  else process.env.CONTENT_UPLOADS_PATH = prevStore;
  if (prevDir === undefined) delete process.env.CONTENT_UPLOADS_DIR;
  else process.env.CONTENT_UPLOADS_DIR = prevDir;
  for (const d of cleanup.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe('POST /api/content/upload — size guard and streaming write', () => {
  test('a declared body over the 200MB limit is 413 without parsing the form', async () => {
    const { storeFile, uploadsDir } = tempPaths();
    process.env.CONTENT_UPLOADS_PATH = storeFile;
    process.env.CONTENT_UPLOADS_DIR = uploadsDir;
    const { POST } = await import('@/app/api/content/upload/route');

    const form = new FormData();
    form.set('file', new File([new Uint8Array([1])], 'huge.png', { type: 'image/png' }));
    const res = await POST(
      new Request('http://test/api/content/upload', {
        method: 'POST',
        headers: { 'content-length': String(300 * 1024 * 1024) },
        body: form,
      }),
    );

    expect(res.status).toBe(413);
    expect((await res.json()).error).toMatch(/200MB/);
  });

  test('a small file still lands on disk byte-for-byte and appends its row', async () => {
    const { storeFile, uploadsDir } = tempPaths();
    process.env.CONTENT_UPLOADS_PATH = storeFile;
    process.env.CONTENT_UPLOADS_DIR = uploadsDir;
    const { POST } = await import('@/app/api/content/upload/route');

    const bytes = new Uint8Array([9, 8, 7, 6, 5]);
    const form = new FormData();
    form.set('file', new File([bytes], 'ref.png', { type: 'image/png' }));
    form.set('title', 'Reference');
    const res = await POST(new Request('http://test/api/content/upload', { method: 'POST', body: form }));

    expect(res.status).toBe(201);
    const { upload } = await res.json();
    expect(upload.title).toBe('Reference');
    expect(upload.kind).toBe('image');
    const written = readFileSync(path.join(uploadsDir, upload.file));
    expect(new Uint8Array(written)).toEqual(bytes);
    expect(upload.file.endsWith('.png')).toBe(true);
  });

  test('a request with no file part is still a 400', async () => {
    const { storeFile, uploadsDir } = tempPaths();
    process.env.CONTENT_UPLOADS_PATH = storeFile;
    process.env.CONTENT_UPLOADS_DIR = uploadsDir;
    const { POST } = await import('@/app/api/content/upload/route');

    const res = await POST(
      new Request('http://test/api/content/upload', { method: 'POST', body: new FormData() }),
    );
    expect(res.status).toBe(400);
  });
});
