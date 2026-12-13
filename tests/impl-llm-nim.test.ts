/**
 * NVIDIA NIM provider (impl follow-up).
 *
 *   - LLM_PROVIDER=nim + NIM_API_KEY  → llmStatus() reports connected with the
 *     active model id, never a fake state.
 *   - LLM_PROVIDER=nim without a key  → not_configured, honest detail.
 *   - getLlmProvider() returns the nim provider by name.
 *
 * Everything runs offline: no network call is made — status and selection only.
 */
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const prev: Record<string, string | undefined> = {};
function stashEnv(names: string[]): void {
  for (const n of names) prev[n] = process.env[n];
}
function restoreEnv(names: string[]): void {
  for (const n of names) {
    if (prev[n] === undefined) delete process.env[n];
    else process.env[n] = prev[n];
  }
}

describe('llm nim provider', () => {
  let tmp = '';
  const watched = ['LLM_PROVIDER', 'NIM_API_KEY', 'NIM_BASE_URL', 'LLM_MODEL', 'GLADOS_ENV_LOCAL'];

  beforeEach(() => {
    stashEnv(watched);
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fndr-nim-'));
    fs.writeFileSync(path.join(tmp, '.env.local'), '', 'utf8');
    process.env.GLADOS_ENV_LOCAL = path.join(tmp, '.env.local');
    delete process.env.LLM_PROVIDER;
    delete process.env.NIM_API_KEY;
    delete process.env.NIM_BASE_URL;
    delete process.env.LLM_MODEL;
  });

  afterEach(() => {
    restoreEnv(watched);
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  test('nim with a key reports connected and names the model', async () => {
    process.env.LLM_PROVIDER = 'nim';
    fs.writeFileSync(path.join(tmp, '.env.local'), 'NIM_API_KEY=nvapi-test', 'utf8');
    const { llmStatus } = await import('@/lib/connectors/llm');
    const status = await llmStatus();
    expect(status.state).toBe('connected');
    expect(status.detail).toContain('NVIDIA NIM');
    expect(status.detail).toContain('nemotron');
  });

  test('nim without a key stays honestly not_configured', async () => {
    process.env.LLM_PROVIDER = 'nim';
    const { llmStatus } = await import('@/lib/connectors/llm');
    const status = await llmStatus();
    expect(status.state).toBe('not_configured');
    expect(status.detail).toContain('NIM_API_KEY');
  });

  test('getLlmProvider selects nim by name', async () => {
    process.env.LLM_PROVIDER = 'nim';
    fs.writeFileSync(path.join(tmp, '.env.local'), 'NIM_API_KEY=nvapi-test', 'utf8');
    const { getLlmProvider } = await import('@/lib/connectors/llm');
    expect(getLlmProvider().name).toBe('nim');
  });

  test('nim chat throws an honest error when the key is missing', async () => {
    process.env.LLM_PROVIDER = 'nim';
    const { chat } = await import('@/lib/connectors/llm');
    await expect(
      chat({ messages: [{ role: 'user', content: 'hi' }] }),
    ).rejects.toThrow(/NIM_API_KEY is not set/);
  });
});
