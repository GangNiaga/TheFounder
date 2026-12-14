import { get as blobGet, list as blobList, put as blobPut } from '@vercel/blob';
import { AgentMessageSchema, type AgentMessage } from '@/lib/schemas';
import type { GladosDb } from '@/lib/db';

/**
 * Agent messages have two homes. Existing installs keep their SQLite history;
 * Vercel uses private Blob objects because its function filesystem is ephemeral.
 * The interface stays small so the chat path does not care which one is active.
 */
export type AgentMessageStore = {
  kind: 'sqlite' | 'blob';
  insert(message: AgentMessage): Promise<void>;
  byAgent(agentId: string): Promise<AgentMessage[]>;
  recent(limit: number): Promise<AgentMessage[]>;
};

export type BlobMessageClient = Pick<typeof import('@vercel/blob'), 'get' | 'list' | 'put'>;

const defaultBlobClient: BlobMessageClient = { get: blobGet, list: blobList, put: blobPut };
const ROOT = 'agent-messages';
const BLOB_TIMEOUT_MS = 15_000;
const timeout = () => AbortSignal.timeout(BLOB_TIMEOUT_MS);

const agentPrefix = (agentId: string): string => `${ROOT}/${encodeURIComponent(agentId)}/`;
const messagePath = (message: AgentMessage): string => `${agentPrefix(message.agentId)}${encodeURIComponent(message.id)}.json`;

function agentIdFromPath(pathname: string): string | null {
  const prefix = `${ROOT}/`;
  if (!pathname.startsWith(prefix)) return null;
  const encoded = pathname.slice(prefix.length).split('/', 1)[0];
  if (!encoded) return null;
  try {
    return decodeURIComponent(encoded);
  } catch {
    return null;
  }
}

const newestFirst = (a: AgentMessage, b: AgentMessage): number =>
  b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id);

const oldestFirst = (a: AgentMessage, b: AgentMessage): number => -newestFirst(a, b);

export function createBlobAgentMessageStore(client: BlobMessageClient, token: string): AgentMessageStore {
  const cache = new Map<string, AgentMessage>();

  async function listPaths(prefix: string): Promise<{ pathname: string; uploadedAt: number }[]> {
    const paths = new Map<string, number>();
    let cursor: string | undefined;
    do {
      const page = await client.list({ prefix, cursor, limit: 1000, token, abortSignal: timeout() });
      page.blobs.forEach((blob) => {
        const uploadedAt = blob.uploadedAt instanceof Date
          ? blob.uploadedAt.getTime()
          : Date.parse(String(blob.uploadedAt ?? ''));
        paths.set(blob.pathname, Number.isFinite(uploadedAt) ? uploadedAt : 0);
      });
      if (!page.hasMore || !page.cursor) break;
      cursor = page.cursor;
    } while (cursor);
    for (const [pathname, message] of cache) {
      if (!pathname.startsWith(prefix) || paths.has(pathname)) continue;
      const createdAt = Date.parse(message.createdAt);
      paths.set(pathname, Number.isFinite(createdAt) ? createdAt : 0);
    }
    return [...paths].map(([pathname, uploadedAt]) => ({ pathname, uploadedAt }));
  }

  async function read(pathname: string): Promise<AgentMessage | null> {
    const cached = cache.get(pathname);
    if (cached) return cached;
    const result = await client.get(pathname, { access: 'private', token, useCache: false, abortSignal: timeout() });
    if (!result) return null;
    if (result.statusCode !== 200 || !result.stream) {
      throw new Error(`Durable agent message is unreadable: ${pathname}`);
    }
    const payload = await new Response(result.stream).json();
    const message = AgentMessageSchema.parse(payload);
    const owner = agentIdFromPath(pathname);
    if (!owner || owner !== message.agentId) {
      throw new Error(`Durable agent message owner does not match its pathname: ${pathname}`);
    }
    const expectedPath = messagePath(message);
    if (expectedPath !== pathname) {
      throw new Error(`Durable agent message id does not match its pathname: ${pathname}`);
    }
    cache.set(pathname, message);
    return message;
  }

  async function readAll(prefix: string): Promise<AgentMessage[]> {
    const paths = await listPaths(prefix);
    const messages = await Promise.all(paths.map(({ pathname }) => read(pathname)));
    return messages.filter((message): message is AgentMessage => message !== null).sort(oldestFirst);
  }

  return {
    kind: 'blob',
    async insert(message) {
      const parsed = AgentMessageSchema.parse(message);
      const pathname = messagePath(parsed);
      await client.put(pathname, JSON.stringify(parsed), {
        access: 'private',
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: 'application/json',
        token,
        abortSignal: timeout(),
      });
      cache.set(pathname, parsed);
    },
    async byAgent(agentId) {
      const messages = await readAll(agentPrefix(agentId));
      return messages.filter((message) => message.agentId === agentId);
    },
    async recent(limit) {
      const cappedLimit = Math.max(0, limit);
      const paths = await listPaths(`${ROOT}/`);
      const newest = paths
        .sort((a, b) => b.uploadedAt - a.uploadedAt || b.pathname.localeCompare(a.pathname))
        .slice(0, cappedLimit);
      const messages = await Promise.all(newest.map(({ pathname }) => read(pathname)));
      return messages.filter((message): message is AgentMessage => message !== null).sort(newestFirst);
    },
  };
}

export function createSqliteAgentMessageStore(db: GladosDb): AgentMessageStore {
  return {
    kind: 'sqlite',
    async insert(message) {
      db.agentMessages.insert(message);
    },
    async byAgent(agentId) {
      return db.agentMessages.byAgent(agentId);
    },
    async recent(limit) {
      return db.agentMessages.recent(limit);
    },
  };
}

/** Production opts into Blob with the store token; every other install stays on SQLite. */
export async function getAgentMessageStore(
  db: GladosDb,
  env: Record<string, string | undefined> = process.env,
  client: BlobMessageClient = defaultBlobClient,
): Promise<AgentMessageStore> {
  const token = env.BLOB_READ_WRITE_TOKEN?.trim();
  return token ? createBlobAgentMessageStore(client, token) : createSqliteAgentMessageStore(db);
}
