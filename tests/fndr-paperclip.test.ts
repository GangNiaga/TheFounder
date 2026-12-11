import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { FailoverAlert } from '@/founderos/lib/agent-failover';

vi.mock('@/lib/paths', () => ({ filmingMode: () => false }));

const LEGACY_TITLE = 'Founder OS Cockpit';
const LEGACY_DESCRIPTION =
  'Standing thread: the operator talks to the Conductor from the Founder OS panel. ' +
  'Conductor: treat new comments here as direct messages from the operator. Reply in this thread, concisely. ' +
  'Delegate real work to the departments/Hermes Workers as separate tasks rather than doing it inline. ' +
  'This issue is a chat lane, not a task: leave it in backlog and never move it to in_progress or blocked, ' +
  'so the handoff and recovery automations skip it while a new comment still wakes you.';
const CURRENT_DESCRIPTION =
  'Standing thread: the operator talks to the Conductor from the FNDR panel. ' +
  'Conductor: treat new comments here as direct messages from the operator. Reply in this thread, concisely. ' +
  'Delegate real work to the departments/Hermes Workers as separate tasks rather than doing it inline. ' +
  'This issue is a chat lane, not a task: leave it in backlog and never move it to in_progress or blocked, ' +
  'so the handoff and recovery automations skip it while a new comment still wakes you.';

const alert: FailoverAlert = {
  agentId: 'agent-1',
  agentName: 'Conductor',
  kind: 'quota_window',
  runFinishedAt: '2026-12-11T06:00:00.000Z',
  message: 'Conductor is parked until its quota resets.',
};

let fetchMock: ReturnType<typeof vi.fn>;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function urlOf(input: RequestInfo | URL): string {
  return typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
}

function bodyOf(init?: RequestInit): Record<string, unknown> {
  return typeof init?.body === 'string' ? (JSON.parse(init.body) as Record<string, unknown>) : {};
}

async function connector() {
  const module = await import('@/founderos/lib/connectors/paperclip');
  module._resetPaperclipBreaker();
  return module;
}

function legacyIssue(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'legacy-1',
    issueNumber: 7,
    title: LEGACY_TITLE,
    description: LEGACY_DESCRIPTION,
    status: 'backlog',
    assigneeAgentId: 'conductor-1',
    assigneeUserId: null,
    ...overrides,
  };
}

function currentIssue(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'current-1',
    issueNumber: 20,
    title: 'FNDR Cockpit',
    description: CURRENT_DESCRIPTION,
    status: 'backlog',
    assigneeAgentId: 'conductor-1',
    assigneeUserId: null,
    ...overrides,
  };
}

describe('FNDR Paperclip cockpit migration', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('PAPERCLIP_API_URL', 'https://paperclip.test');
    vi.stubEnv('PAPERCLIP_BOARD_KEY', 'test-board-key');
    vi.stubEnv('PAPERCLIP_COMPANY_ID', 'company-1');
    vi.stubEnv('PAPERCLIP_COCKPIT_ISSUE_ID', '');
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.resetModules();
  });

  test('identity migration patches exact legacy fields but preserves operator-edited descriptions', async () => {
    const { cockpitIdentityPatch, cockpitIssueCreateBody } = await import('@/founderos/lib/cockpit-issue');
    expect(cockpitIssueCreateBody({ conductorId: 'conductor-1' })).toMatchObject({ title: 'FNDR Cockpit', description: CURRENT_DESCRIPTION });
    expect(cockpitIdentityPatch({ title: LEGACY_TITLE, description: LEGACY_DESCRIPTION })).toEqual({ title: 'FNDR Cockpit', description: CURRENT_DESCRIPTION });
    expect(cockpitIdentityPatch({ title: LEGACY_TITLE, description: 'Operator edited notes' })).toEqual({ title: 'FNDR Cockpit' });
    expect(cockpitIdentityPatch({ title: 'Unrelated issue', description: LEGACY_DESCRIPTION })).toEqual({});
  });

  test('a single legacy issue is reused and migrated without creating another cockpit', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = urlOf(input);
      if (url.includes('/issues?limit=100&offset=0')) return json({ issues: [legacyIssue()] });
      if (url.endsWith('/api/issues/legacy-1') && init?.method === 'PATCH') return json({ ok: true });
      throw new Error(`Unexpected request: ${init?.method ?? 'GET'} ${url}`);
    });
    const { ensureCockpitIssue } = await connector();
    await expect(ensureCockpitIssue()).resolves.toBe('legacy-1');
    const patch = fetchMock.mock.calls.find(([, init]) => init?.method === 'PATCH');
    expect(patch).toBeDefined();
    expect(bodyOf(patch?.[1])).toEqual({ title: 'FNDR Cockpit', description: CURRENT_DESCRIPTION });
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(false);
  });

  test('a failed identity PATCH still returns the existing ID and never falls through to create', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = urlOf(input);
      if (url.includes('/issues?limit=100&offset=0')) return json({ issues: [legacyIssue()] });
      if (url.endsWith('/api/issues/legacy-1') && init?.method === 'PATCH') return json({ error: 'read only' }, 403);
      throw new Error(`Unexpected request: ${init?.method ?? 'GET'} ${url}`);
    });
    const { ensureCockpitIssue } = await connector();
    await expect(ensureCockpitIssue()).resolves.toBe('legacy-1');
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(false);
  });

  test('current FNDR wins over an older legacy duplicate without a destructive merge', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = urlOf(input);
      if (url.includes('/issues?limit=100&offset=0')) return json({ issues: [legacyIssue(), currentIssue()] });
      throw new Error(`Unexpected request: ${url}`);
    });
    const { ensureCockpitIssue } = await connector();
    await expect(ensureCockpitIssue()).resolves.toBe('current-1');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test('duplicate legacy issues use deterministic ordering without renaming either thread', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = urlOf(input);
      if (url.includes('/issues?limit=100&offset=0')) {
        return json({ issues: [legacyIssue({ id: 'legacy-2', issueNumber: 8 }), legacyIssue({ id: 'legacy-1', issueNumber: 7 })] });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    const { ensureCockpitIssue } = await connector();
    await expect(ensureCockpitIssue()).resolves.toBe('legacy-1');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test('legacy cockpit discovery continues beyond the first 100 board issues', async () => {
    const unrelated = Array.from({ length: 100 }, (_, index) => ({ id: `task-${index}`, issueNumber: index + 1, title: 'Ordinary task', status: 'todo' }));
    fetchMock.mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = urlOf(input);
      if (url.includes('/issues?limit=100&offset=0')) return json({ issues: unrelated });
      if (url.includes('/issues?limit=100&offset=100')) return json({ issues: [legacyIssue()] });
      if (url.endsWith('/api/issues/legacy-1') && init?.method === 'PATCH') return json({ ok: true });
      throw new Error(`Unexpected request: ${init?.method ?? 'GET'} ${url}`);
    });
    const { ensureCockpitIssue } = await connector();
    await expect(ensureCockpitIssue()).resolves.toBe('legacy-1');
    expect(fetchMock.mock.calls.some(([input]) => urlOf(input).includes('offset=100'))).toBe(true);
  });

  test('a closed legacy cockpit is not reopened; one FNDR cockpit is created', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = urlOf(input);
      if (url.includes('/issues?limit=100&offset=0')) return json({ issues: [legacyIssue({ status: 'done' })] });
      if (url.endsWith('/api/companies/company-1/agents')) return json({ agents: [{ id: 'conductor-1', name: 'Conductor', status: 'idle' }] });
      if (url.endsWith('/api/companies/company-1/issues') && init?.method === 'POST') return json({ id: 'new-fndr-1' });
      throw new Error(`Unexpected request: ${init?.method ?? 'GET'} ${url}`);
    });
    const { ensureCockpitIssue } = await connector();
    await expect(ensureCockpitIssue()).resolves.toBe('new-fndr-1');
    const create = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST');
    expect(create).toBeDefined();
    expect(bodyOf(create?.[1])).toMatchObject({ title: 'FNDR Cockpit', description: CURRENT_DESCRIPTION, status: 'backlog', assigneeAgentId: 'conductor-1' });
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'PATCH')).toBe(false);
  });

  test('repair combines exact identity migration with safe status and assignee restoration', async () => {
    const unsafe = legacyIssue({ status: 'in_progress', assigneeAgentId: 'other-agent', assigneeUserId: 'user-1' });
    fetchMock.mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = urlOf(input);
      if (url.includes('/issues?limit=100&offset=0')) return json({ issues: [unsafe] });
      if (url.endsWith('/api/issues/legacy-1') && (init?.method ?? 'GET') === 'GET') return json({ issue: unsafe });
      if (url.endsWith('/api/companies/company-1/agents')) return json({ agents: [{ id: 'conductor-1', name: 'Conductor', status: 'idle' }] });
      if (url.endsWith('/api/issues/legacy-1') && init?.method === 'PATCH') return json({ ok: true });
      throw new Error(`Unexpected request: ${init?.method ?? 'GET'} ${url}`);
    });
    const { repairCockpitIssue } = await connector();
    await expect(repairCockpitIssue()).resolves.toBe('patched');
    const patch = fetchMock.mock.calls.find(([, init]) => init?.method === 'PATCH');
    expect(bodyOf(patch?.[1])).toEqual({
      title: 'FNDR Cockpit',
      description: CURRENT_DESCRIPTION,
      status: 'backlog',
      assigneeAgentId: 'conductor-1',
      assigneeUserId: null,
    });
  });
});

describe('FNDR failover alert compatibility', () => {
  test('new rendering uses FNDR while both old and new full markers dedupe', async () => {
    const { failoverAlertMarker, isAlertPosted, renderFailoverAlert } = await import('@/founderos/lib/agent-failover');
    expect(failoverAlertMarker(alert)).toBe('[FNDR failover] Conductor quota_window 2026-12-11T06:00:00.000Z');
    expect(renderFailoverAlert(alert)).toContain('[FNDR failover]');
    expect(isAlertPosted(alert, [{ body: '[Founder OS failover] Conductor quota_window 2026-12-11T06:00:00.000Z\nold alert' }])).toBe(true);
    expect(isAlertPosted(alert, [{ body: '[FNDR failover] Conductor quota_window 2026-12-11T06:00:00.000Z\nnew alert' }])).toBe(true);
    expect(isAlertPosted(alert, [{ body: '[Founder OS failover] Conductor quota_window 2026-12-11T07:00:00.000Z\ndifferent run' }])).toBe(false);
    expect(isAlertPosted(alert, [{ body: '[Founder OS failover] Research quota_window 2026-12-11T06:00:00.000Z\ndifferent agent' }])).toBe(false);
  });
});
