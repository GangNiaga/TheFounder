import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import type { ReadableStream as NodeReadableStream } from 'node:stream/web';
import { addUpload, ensureUploadsDir, type UploadAsset } from '@/lib/content-uploads';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs'; // writes to the local filesystem — keep off the edge runtime

/**
 * Real multipart upload into the content studio's reference library.
 * Whitelisted by extension only (never by declared MIME, which the client
 * controls); the file lands under public/content-media/uploads/<uuid>.<ext>
 * and a row is appended to the uploads store so the Composer's reference
 * tray and the Library's Uploads section read the same truth.
 */

const EXT_KIND: Record<string, UploadAsset['kind']> = {
  jpg: 'image',
  jpeg: 'image',
  png: 'image',
  webp: 'image',
  mp4: 'video',
  mov: 'video',
  webm: 'video',
  mp3: 'audio',
  wav: 'audio',
  m4a: 'audio',
};

const MAX_BYTES = 200 * 1024 * 1024;
/** Slack for the multipart envelope (boundaries, part headers, the title field). */
const MULTIPART_OVERHEAD = 1024 * 1024;

const tooLarge = () =>
  NextResponse.json({ error: 'file exceeds the 200MB upload limit' }, { status: 413 });

export async function POST(request: Request) {
  // Refuse an oversize body BEFORE formData() buffers it. `formData()` must hold
  // the whole multipart envelope in memory before it can hand back a File, so
  // the declared Content-Length is the only early signal that the request is
  // bigger than this route will ever accept.
  const declared = Number(request.headers.get('content-length') ?? '');
  if (Number.isFinite(declared) && declared > MAX_BYTES + MULTIPART_OVERHEAD) return tooLarge();

  const form = await request.formData().catch(() => null);
  const file = form?.get('file');
  if (!form || !(file instanceof File)) {
    return NextResponse.json({ error: 'a file is required' }, { status: 400 });
  }

  const ext = path.extname(file.name).slice(1).toLowerCase();
  const kind = EXT_KIND[ext];
  if (!kind) {
    return NextResponse.json({ error: `unsupported file type: .${ext || 'unknown'}` }, { status: 400 });
  }
  if (file.size > MAX_BYTES) return tooLarge();

  const id = randomUUID();
  const filename = `${id}.${ext}`;
  const dir = ensureUploadsDir();
  // Stream the parsed File straight to disk. `Buffer.from(await file.arrayBuffer())`
  // held a second full copy of the body (up to 200 MB per concurrent upload) on
  // top of what formData() already buffered.
  const body = Readable.fromWeb(file.stream() as unknown as NodeReadableStream<Uint8Array>);
  await writeFile(path.join(dir, filename), body);

  const titleRaw = form.get('title');
  const title = typeof titleRaw === 'string' && titleRaw.trim() ? titleRaw.trim() : file.name;

  const asset = addUpload({ id, file: filename, kind, title, createdAt: new Date().toISOString() });
  return NextResponse.json({ upload: asset }, { status: 201 });
}
