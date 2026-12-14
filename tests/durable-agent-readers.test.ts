import { afterEach, describe, expect, test, vi } from 'vitest';
import { openDb } from '@/lib/db';
import { recentActivity } from '@/lib/agents/activity';
import { buildAgentDirectory } from '@/lib/agent-directory';
import type { AgentMessageStore } from '@/lib/agent-message-store';
import type { AgentMessage } from '@/lib/schemas';

const DURABLE_MESSAGE: AgentMessage = {
  id: 'durable-message',
  agentId: 'data-agent',
  role: 'assistant',
  content: 'Durable answer',
  toolCalls: [],
  createdAt: '2026-12-14T08:00:00.000Z',
};

function durableStore(): AgentMessageStore {
  return {
    kind: 'blob',
    insert: vi.fn(async () => undefined),
    byAgent: vi.fn(async (agentId: string) => (agentId === 'data-agent' ? [DURABLE_MESSAGE] : [])),
    recent: vi.fn(async () => [DURABLE_MESSAGE]),
  };
}

function dbWithDataAgent() {
  const db = openDb(':memory:');
  db.departments.insert({
    id: 'dept-tech',
    name: 'Tech',
    slug: 'tech',
    tagline: '',
    color: '#000000',
    order: 0,
  });
  db.agents.insert({
    id: 'data-agent',
    departmentId: 'dept-tech',
    name: 'Optimal Engine',
    role: 'Analyst',
    status: 'active',
    tier: 'specialist',
    description: 'Reads live data',
    model: '',
    tools: [],
    parentId: null,
    instance: 'builtin',
  });
  return db;
}

describe('durable agent message readers', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test('the activity feed includes assistant turns from the durable store', async () => {
    const messages = durableStore();

    const events = await recentActivity(openDb(':memory:'), 50, { messages });

    expect(events).toEqual([
      {
        kind: 'message',
        agentId: 'data-agent',
        at: DURABLE_MESSAGE.createdAt,
        summary: DURABLE_MESSAGE.content,
      },
    ]);
    expect(messages.recent).toHaveBeenCalledWith(50);
  });

  test('the agent directory opens AgentSheet chat history from the durable store', async () => {
    const messages = durableStore();

    const directory = await buildAgentDirectory(dbWithDataAgent(), { messages });

    expect(directory.messagesByAgent['data-agent']?.map((message) => message.id)).toEqual(['durable-message']);
    expect(messages.byAgent).toHaveBeenCalledWith('data-agent');
  });

  test('the agent directory default store keeps local SQLite history available', async () => {
    vi.stubEnv('BLOB_READ_WRITE_TOKEN', '');
    const db = dbWithDataAgent();
    db.agentMessages.insert(DURABLE_MESSAGE);

    const directory = await buildAgentDirectory(db);

    expect(directory.messagesByAgent['data-agent']?.map((message) => message.id)).toEqual(['durable-message']);
  });
});
