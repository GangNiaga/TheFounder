import { NextResponse } from 'next/server';
import { getDb } from '@/lib/data';
import { buildThread } from '@/lib/chats-view';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * One thread, oldest first, 50 a page (`?before=<ISO>` pages back). The Wizard
 * (`conductor`) reads the latest Wizard project; every other agent reads
 * agent messages. Unknown agent: 404. Reads the active durable message store.
 */
export async function GET(req: Request, { params }: { params: Promise<{ agentId: string }> }) {
  const { agentId } = await params;
  const url = new URL(req.url);
  const t = await buildThread(getDb(), agentId, req.url, {
    before: url.searchParams.get('before'),
    limit: Number(url.searchParams.get('limit')) || undefined,
  });
  if (!t) return NextResponse.json({ error: `unknown agent: ${agentId}` }, { status: 404 });
  const { messages, hasMore, mode, sample, ...agent } = t;
  return NextResponse.json({ agent: { id: agent.agentId, name: agent.name, description: agent.role, avatar: agent.avatar, source: agent.source, projectName: agent.projectName }, messages, hasMore, mode, sample });
}
