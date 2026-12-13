/**
 * Wizard stream-json fallback (impl follow-up).
 *
 * Some installs answer `claude -p --output-format json` with a stream-json
 * event array instead of the single envelope; the exchange fallback used to
 * store the raw event stream as the reply text, so the thread showed the
 * "init" event JSON. extractStreamText pulls the real reply out: the final
 * result event wins, else assistant text blocks.
 */
import { describe, expect, test } from 'vitest';
import { extractStreamText } from '@/lib/wizard/claude';

describe('extractStreamText', () => {
  test('prefers the final result event over assistant blocks', () => {
    const stdout = JSON.stringify([
      { type: 'system', subtype: 'init', cwd: 'C:\\FNDR', session_id: 'abc' },
      { type: 'assistant', message: { content: [{ type: 'text', text: 'partial' }] } },
      { type: 'result', subtype: 'success', result: 'the final reply' },
    ]);
    expect(extractStreamText(stdout)).toBe('the final reply');
  });

  test('joins assistant text blocks when there is no result event', () => {
    const stdout = JSON.stringify([
      { type: 'system', subtype: 'init' },
      { type: 'assistant', message: { content: [{ type: 'text', text: 'Hello ' }] } },
      { type: 'assistant', message: { content: [{ type: 'text', text: 'there.' }, { type: 'tool_use', name: 'Read' }] } },
    ]);
    expect(extractStreamText(stdout)).toBe('Hello there.');
  });

  test('ignores non-text blocks and system events', () => {
    const stdout = JSON.stringify([
      { type: 'system', subtype: 'init', tools: ['Read'] },
      { type: 'assistant', message: { content: [{ type: 'thinking', thinking: 'hmm' }] } },
    ]);
    expect(extractStreamText(stdout)).toBeNull();
  });

  test('returns null for non-JSON and for a bare envelope object', () => {
    expect(extractStreamText('just some prose')).toBeNull();
    expect(extractStreamText(JSON.stringify({ result: 'envelope' }))).toBeNull();
  });
});
