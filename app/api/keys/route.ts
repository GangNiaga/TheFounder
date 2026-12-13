import { NextResponse } from 'next/server';
import { z } from 'zod';
import { upsertEnvLocal } from '@/lib/creds';
import { KEY_SLOTS, listKeyStatuses } from '@/lib/keys';

export const dynamic = 'force-dynamic';

export async function GET() {
  // masked statuses only — raw values never cross this boundary
  return NextResponse.json({ keys: listKeyStatuses() });
}

const SetKeySchema = z.object({
  envVar: z.string().regex(/^[A-Z_][A-Z0-9_]*$/),
  value: z.string().min(1).max(4096),
});

export async function POST(request: Request) {
  const parsed = SetKeySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { envVar, value } = parsed.data;
  if (!KEY_SLOTS.some((s) => s.envVar === envVar)) {
    return NextResponse.json({ error: `unknown key slot: ${envVar}` }, { status: 400 });
  }
  // Persisted through the one atomic writer, which targets envLocalPath() —
  // the same resolver every reader uses. The value is NOT copied into
  // process.env: runtimeEnv()/resolveCred() read .env.local fresh, so the next
  // connector call already sees it, and a live secret never appears in the
  // inherited environment of a child process.
  upsertEnvLocal({ [envVar]: value });
  return NextResponse.json({ ok: true, envVar });
}
