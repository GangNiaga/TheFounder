import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { NextResponse } from 'next/server';
import { mediaRootFor, resolveChatDb } from '@/lib/connectors/whatsapp';

export const dynamic = 'force-dynamic';

const TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.mov': 'video/quicktime',
  '.opus': 'audio/ogg',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.caf': 'audio/x-caf',
  '.pdf': 'application/pdf',
};

/**
 * Largest slice one request may pull. A `<video>`/`<audio>` element opens with
 * `Range: bytes=0-` (i.e. "the whole remainder of the file"), so an uncapped
 * window reads the entire media file into RAM per request — and a Buffer body
 * copies it a second time. 4 MB is several seconds of video or a whole voice
 * note, and it is the ceiling the browser's next seek asks from.
 */
const MAX_CHUNK = 4 * 1024 * 1024;

/**
 * The file as a Web stream: `fs.createReadStream` reads only the requested
 * window, and `Readable.toWeb` hands it to the Response without ever holding
 * the bytes. `end` is inclusive in both APIs, so the arithmetic matches.
 */
function fileStream(file: string, start: number, end: number): ReadableStream {
  return Readable.toWeb(fs.createReadStream(file, { start, end })) as unknown as ReadableStream;
}

/**
 * Serve one downloaded WhatsApp media file. Like the avatar route, these live
 * outside the project and cannot be served statically.
 *
 * The `f` parameter is a path, which makes containment the whole security
 * story: it is rejected outright if it escapes, and the resolved file must
 * still sit under Message/ after normalisation. Range requests are honoured so
 * voice notes and video can seek instead of re-downloading — bounded by
 * MAX_CHUNK and streamed, never buffered whole.
 */
export async function GET(req: Request) {
  const rel = new URL(req.url).searchParams.get('f') ?? '';
  if (!rel || rel.includes('..') || path.isAbsolute(rel)) {
    return NextResponse.json({ error: 'bad path' }, { status: 400 });
  }
  const dbPath = resolveChatDb();
  if (!dbPath) return NextResponse.json({ error: 'whatsapp not found' }, { status: 404 });

  const root = path.resolve(mediaRootFor(dbPath));
  const file = path.resolve(root, rel);
  if (file !== root && !file.startsWith(root + path.sep)) {
    return NextResponse.json({ error: 'bad path' }, { status: 400 });
  }

  const stat = await fs.promises.stat(file).catch(() => null);
  if (!stat) return NextResponse.json({ error: 'not downloaded' }, { status: 404 });
  if (!stat.isFile()) return NextResponse.json({ error: 'not a file' }, { status: 400 });

  const size = stat.size;
  const type = TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream';
  const range = req.headers.get('range');
  const base = {
    'Content-Type': type,
    'Cache-Control': 'private, max-age=86400',
    'Accept-Ranges': 'bytes',
  };

  if (range) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    // A suffix range (`bytes=-500`) has an empty first field: it means "the
    // last N bytes", never "from 0". Reading it as start=0 returned the head
    // of the file under a valid-looking 206.
    if (m && (m[1] !== '' || m[2] !== '')) {
      let start: number;
      let end: number;
      if (m[1] === '') {
        const suffix = parseInt(m[2], 10);
        start = Math.max(0, size - Math.min(suffix, size));
        end = size - 1;
      } else {
        start = parseInt(m[1], 10);
        end = m[2] === '' ? size - 1 : Math.min(parseInt(m[2], 10), size - 1);
      }
      if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= size) {
        // Unsatisfiable (RFC 9110 §14.4): say so instead of returning bytes.
        return new NextResponse(null, {
          status: 416,
          headers: { ...base, 'Content-Range': `bytes */${size}` },
        });
      }
      if (end - start + 1 > MAX_CHUNK) end = start + MAX_CHUNK - 1;
      return new NextResponse(fileStream(file, start, end), {
        status: 206,
        headers: {
          ...base,
          'Content-Range': `bytes ${start}-${end}/${size}`,
          'Content-Length': String(end - start + 1),
        },
      });
    }
  }

  if (size === 0) return new NextResponse(null, { headers: { ...base, 'Content-Length': '0' } });
  return new NextResponse(fileStream(file, 0, size - 1), {
    headers: { ...base, 'Content-Length': String(size) },
  });
}
