/**
 * The Chats rail and the Chats API must agree (impl follow-up).
 *
 * `chatThreads` (lib/chats.ts) falls back to the raw agent id when the DB
 * roster does not list an agent, so the rail can show a thread whose agent id
 * only exists in the code roster (lib/agents/real.ts) — the demo roster uses
 * other ids (`ag-atlas`…), while the chat API writes under the code roster.
 * `buildThread` (lib/chats-view.ts) used to 404 on exactly that id, so the
 * rail promised a thread the API refused to open.
 *
 * Rule under test: an agent id with messages opens; an id with no messages and
 * no roster row is still unknown (404).
 */
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { mkdtempSync } from 'node:fs';
import os, { tmpdir } from 'node:os';
import path from 'node:path';
import { invalidateModeCache } from '@/lib/paths';
import { getDb } from '@/lib/data';

let dir = '';

beforeAll(() => {
  const root = mkdtempSync(path.join(tmpdir(), 'glados-chats-roster-'));
  process.env.GLADOS_DB = path.join(root, 'test.db');
});

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), 'glados-chats-roster-env-'));
  vi.stubEnv('GLADOS_ENV_LOCAL', path.join(dir, '.env.local'));
  vi.stubEnv('GLADOS_MODE_FILE', path.join(dir, '.glados-mode'));
  vi.stubEnv('DEMO_MODE', '0');
  invalidateModeCache();
});

afterEach(() => {
  vi.unstubAllEnvs();
  invalidateModeCache();
});

const NOW = new Date().toISOString();

const getThread = async (agentId: string) => {
  const { GET } = await import('@/app/api/chats/[agentId]/route');
  return GET(new Request(`http://localhost/api/chats/${agentId}`), { params: Promise.resolve({ agentId }) });
};

describe('chats roster mismatch', () => {
  test('a thread for an agent the roster does not list still opens', async () => {
    getDb().agentMessages.insert({
      id: 'ghost-1',
      agentId: 'ghost-agent',
      role: 'user',
      content: 'is anybody there?',
      toolCalls: [],
      createdAt: NOW,
    });

    const res = await getThread('ghost-agent');
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.messages.map((m: { id: string }) => m.id)).toEqual(['ghost-1']);
    // Honest naming: no roster row, so the raw id is the name — no invented persona.
    expect(body.agent.name).toBe('ghost-agent');
  });

  test('an agent id with no messages and no roster row is still 404', async () => {
    const res = await getThread('nope');
    expect(res.status).toBe(404);
    expect((await res.json()).error).toMatch(/unknown agent/);
  });

  test('the view opens such a thread when ?agent= names it', async () => {
    getDb().agentMessages.insert({
      id: 'ghost-2',
      agentId: 'ghost-agent',
      role: 'assistant',
      content: 'here',
      toolCalls: [],
      createdAt: NOW,
    });

    const { buildChatsView } = await import('@/lib/chats-view');
    const view = await buildChatsView(getDb(), 'http://localhost/chats?agent=ghost-agent', { agent: 'ghost-agent' });
    expect(view.selected).toBe('ghost-agent');
    expect(view.open?.agentId).toBe('ghost-agent');
    expect(view.threads.some((t) => t.agentId === 'ghost-agent')).toBe(true);
  });
});
