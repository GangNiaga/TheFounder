import { afterEach, describe, expect, test, vi } from 'vitest';
import { openDb } from '@/lib/db';
import { realAgents } from '@/lib/agents/real';
import { chatWithAgent } from '@/lib/agents/chat';
import { invalidateModeCache } from '@/lib/paths';
import { createBlobAgentMessageStore, getAgentMessageStore, type BlobMessageClient } from '@/lib/agent-message-store';

const NOW = '2026-12-14T08:00:00.000Z';

type StoredRow = { pathname: string; body: string };

function fakeBlobClient(rows: StoredRow[] = []) {
  const byPath = new Map(rows.map((row) => [row.pathname, row.body]));
  const client = {
    put: vi.fn(async (pathname: string, body: string) => {
      byPath.set(pathname, body);
      return { pathname, url: `https://private.blob.test/${pathname}` };
    }),
    list: vi.fn(async ({ prefix = '' }: { prefix?: string }) => ({
      blobs: [...byPath.keys()]
        .filter((pathname) => pathname.startsWith(prefix))
        .map((pathname) => ({ pathname })),
      hasMore: false,
    })),
    get: vi.fn(async (pathname: string) => {
      const body = byPath.get(pathname);
      if (body === undefined) return null;
      return { statusCode: 200, stream: new Response(body).body };
    }),
  };
  return { client: client as unknown as BlobMessageClient, byPath };
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  invalidateModeCache();
});

describe('durable agent message store', () => {
  test('the Blob token selects the durable store while other installs keep SQLite', async () => {
    const { client } = fakeBlobClient();
    const db = openDb(':memory:');

    expect((await getAgentMessageStore(db, { BLOB_READ_WRITE_TOKEN: 'blob-token' }, client)).kind).toBe('blob');
    expect((await getAgentMessageStore(db, {}, client)).kind).toBe('sqlite');
  });

  test('a private Blob message survives a new store instance and keeps thread order', async () => {
    const { client, byPath } = fakeBlobClient();
    const store = createBlobAgentMessageStore(client, 'blob-token');

    await store.insert({
      id: 'message-user',
      agentId: 'data-agent',
      role: 'user',
      content: 'What changed?',
      toolCalls: [],
      createdAt: NOW,
    });
    await store.insert({
      id: 'message-assistant',
      agentId: 'data-agent',
      role: 'assistant',
      content: 'This changed.',
      toolCalls: [],
      createdAt: '2026-12-14T08:00:01.000Z',
    });

    const nextInstance = createBlobAgentMessageStore(client, 'blob-token');
    expect((await nextInstance.byAgent('data-agent')).map((m) => m.id)).toEqual([
      'message-user',
      'message-assistant',
    ]);
    expect((await nextInstance.recent(10)).map((m) => m.id)).toEqual([
      'message-assistant',
      'message-user',
    ]);
    expect(client.put).toHaveBeenCalledWith(
      'agent-messages/data-agent/message-user.json',
      expect.any(String),
      expect.objectContaining({
        access: 'private',
        addRandomSuffix: false,
        allowOverwrite: true,
        token: 'blob-token',
      }),
    );
    expect(byPath.has('agent-messages/data-agent/message-assistant.json')).toBe(true);
  });

  test('recent reads only the newest message bodies needed for the requested limit', async () => {
    const { client } = fakeBlobClient([
      {
        pathname: 'agent-messages/data-agent/message-older.json',
        body: JSON.stringify({
          id: 'message-older',
          agentId: 'data-agent',
          role: 'user',
          content: 'Older',
          toolCalls: [],
          createdAt: '2026-12-14T07:00:00.000Z',
        }),
      },
      {
        pathname: 'agent-messages/data-agent/message-newer.json',
        body: JSON.stringify({
          id: 'message-newer',
          agentId: 'data-agent',
          role: 'assistant',
          content: 'Newer',
          toolCalls: [],
          createdAt: '2026-12-14T08:00:00.000Z',
        }),
      },
    ]);
    vi.mocked(client.list).mockResolvedValue({
      blobs: [
        {
          pathname: 'agent-messages/data-agent/message-older.json',
          uploadedAt: new Date('2026-12-14T07:00:00.000Z'),
          url: 'https://private.blob.test/message-older',
          downloadUrl: 'https://private.blob.test/message-older?download=1',
          size: 128,
          etag: 'older-etag',
        },
        {
          pathname: 'agent-messages/data-agent/message-newer.json',
          uploadedAt: new Date('2026-12-14T08:00:00.000Z'),
          url: 'https://private.blob.test/message-newer',
          downloadUrl: 'https://private.blob.test/message-newer?download=1',
          size: 128,
          etag: 'newer-etag',
        },
      ],
      hasMore: false,
    });
    const messages = createBlobAgentMessageStore(client, 'blob-token');

    expect((await messages.recent(1)).map((message) => message.id)).toEqual(['message-newer']);
    expect(client.get).toHaveBeenCalledTimes(1);
    expect(client.get).toHaveBeenCalledWith(
      'agent-messages/data-agent/message-newer.json',
      expect.any(Object),
    );
  });

  test('a message stored under another agent prefix is rejected instead of silently disappearing', async () => {
    const { client } = fakeBlobClient([
      {
        pathname: 'agent-messages/data-agent/message-wrong-owner.json',
        body: JSON.stringify({
          id: 'message-wrong-owner',
          agentId: 'other-agent',
          role: 'assistant',
          content: 'Wrong owner',
          toolCalls: [],
          createdAt: NOW,
        }),
      },
    ]);
    const messages = createBlobAgentMessageStore(client, 'blob-token');

    await expect(messages.byAgent('data-agent')).rejects.toThrow(/does not match/i);
  });

  test('a corrupt durable payload fails loudly instead of being treated as a missing message', async () => {
    const { client } = fakeBlobClient([
      {
        pathname: 'agent-messages/data-agent/message-corrupt.json',
        body: '{not-json',
      },
    ]);
    const messages = createBlobAgentMessageStore(client, 'blob-token');

    await expect(messages.byAgent('data-agent')).rejects.toThrow();
  });

  test('a Blob transport failure is surfaced instead of falling back to ephemeral state', async () => {
    const { client } = fakeBlobClient();
    vi.mocked(client.list).mockRejectedValueOnce(new Error('Blob unavailable'));
    const messages = createBlobAgentMessageStore(client, 'blob-token');

    await expect(messages.byAgent('data-agent')).rejects.toThrow(/Blob unavailable/);
  });

  test('a newly written message is visible immediately even before Blob listing catches up', async () => {
    const { client } = fakeBlobClient();
    const messages = createBlobAgentMessageStore(client, 'blob-token');

    await messages.insert({
      id: 'message-write-through',
      agentId: 'data-agent',
      role: 'user',
      content: 'Fresh turn',
      toolCalls: [],
      createdAt: NOW,
    });
    vi.mocked(client.list).mockResolvedValueOnce({ blobs: [], hasMore: false });

    expect((await messages.byAgent('data-agent')).map((m) => m.id)).toEqual(['message-write-through']);
  });

  test('live agent chat writes both turns through the durable store', async () => {
    const { client } = fakeBlobClient();
    const messages = createBlobAgentMessageStore(client, 'blob-token');
    vi.stubEnv('LLM_PROVIDER', 'stub');

    const result = await chatWithAgent(openDb(':memory:'), realAgents, 'data-agent', 'hello agent', { messages });

    expect(result.reply).toContain('hello agent');
    expect((await messages.byAgent('data-agent')).map((m) => m.role)).toEqual(['user', 'assistant']);
  });

  test('the chat rail and deep link open a durable thread for an id absent from the SQLite roster', async () => {
    const { client } = fakeBlobClient([
      {
        pathname: 'agent-messages/data-agent/message-durable.json',
        body: JSON.stringify({
          id: 'message-durable',
          agentId: 'data-agent',
          role: 'assistant',
          content: 'Durable reply',
          toolCalls: [],
          createdAt: NOW,
        }),
      },
    ]);
    const messages = createBlobAgentMessageStore(client, 'blob-token');
    vi.stubEnv('DEMO_MODE', '0');
    vi.stubEnv('GLADOS_DEFAULT_MODE', 'real');
    invalidateModeCache();

    const { buildChatsView } = await import('@/lib/chats-view');
    const view = await buildChatsView(openDb(':memory:'), 'http://localhost/chats?agent=data-agent', {
      agent: 'data-agent',
      messages,
    });

    expect(view.selected).toBe('data-agent');
    expect(view.open?.messages.map((m) => m.id)).toEqual(['message-durable']);
    expect(view.threads.some((thread) => thread.agentId === 'data-agent')).toBe(true);
  });
});
