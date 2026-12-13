import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { assembleSnapshot, type BrandDealsSnapshot, type Deal } from '@/lib/brand-deals';
import type { DealFilter } from '@/lib/brand-deals-view';
import { filterDeals, matchesFilter, parseDealQuery, SLASH_TOKENS } from '@/components/brand-deals/use-deal-board';

/**
 * M-9 regression guard: the Classic DealBoard used to carry a private copy of
 * the board's poll, clock and filters. It now renders from
 * `use-deal-board.ts`, and this file pins two things so the copy cannot come
 * back:
 *
 *  1. the shared filter helpers behave exactly like the inline block that was
 *     deleted (same slash tokens, same text matching, same stage predicates);
 *  2. the 30 s poll and the filter code live in the hook only — DealBoard.tsx
 *     must not contain its own `setInterval(refresh, …)`, `matchesFilter` or
 *     `tokenFilter`.
 */

const FIX = path.join(process.cwd(), 'tests', 'fixtures', 'brand-deals');
const state = JSON.parse(readFileSync(path.join(FIX, 'state.json'), 'utf8'));
const logText = readFileSync(path.join(FIX, 'bdpilot.log'), 'utf8');
const listText = readFileSync(path.join(FIX, 'gsend-list.txt'), 'utf8');
const sources = { state: true, log: true, drafts: true };

function snapshot(): BrandDealsSnapshot {
  return assembleSnapshot(state, logText, listText, sources, []);
}

/**
 * The inline filter block that used to sit at DealBoard.tsx:412-439, kept
 * verbatim (minus the JSX) as the reference the shared helper must match.
 */
const REFERENCE_TOKENS: Record<string, DealFilter> = {
  '/unique': 'unique',
  '/approval': 'approval',
  '/won': 'won',
  '/lost': 'lost',
};

function referenceFilter(deals: Deal[], stageFilter: DealFilter, query: string): Deal[] {
  const slashToken = query.trim().startsWith('/') ? query.trim().split(/\s+/)[0] : null;
  const textQuery = (slashToken ? query.trim().slice(slashToken.length) : query).trim().toLowerCase();
  const matches = (d: Deal, f: DealFilter): boolean => {
    if (f === 'all') return true;
    if (f === 'unique') return d.tag === 'UNIQUE';
    if (f === 'won' || f === 'lost') return d.outcome === f;
    if (f === 'closed') return d.stage === 'closed';
    return d.stage === f;
  };
  const tokenFilter: DealFilter | null = slashToken ? (REFERENCE_TOKENS[slashToken] ?? null) : null;
  return deals.filter((d) => {
    if (!matches(d, stageFilter)) return false;
    if (tokenFilter && !matches(d, tokenFilter)) return false;
    if (textQuery) {
      const hay = `${d.brand} ${d.email} ${d.subject} ${d.tagReason} ${d.summary ?? ''}`.toLowerCase();
      if (!hay.includes(textQuery)) return false;
    }
    return true;
  });
}

const STAGES: DealFilter[] = ['all', 'unique', 'approval', 'sent', 'won', 'lost', 'closed'];

describe('shared board filters equal the deleted inline block (M-9)', () => {
  const snap = snapshot();
  const sampleBrand = snap.deals[0]?.brand ?? 'acme';
  const QUERIES = [
    '',
    '/unique',
    '/approval',
    '/won',
    '/lost',
    '/closed',
    '/unique acme',
    '/nope acme',
    sampleBrand.slice(0, Math.min(4, sampleBrand.length)),
  ];

  test('the slash-token table is the one the inline block hard-coded', () => {
    expect(SLASH_TOKENS).toEqual(REFERENCE_TOKENS);
  });

  test('every stage × query pair yields the same list as the inline block', () => {
    for (const stage of STAGES) {
      for (const query of QUERIES) {
        expect(
          filterDeals(snap.deals, stage, query, null).map((d) => d.id),
          `stage=${stage} query=${JSON.stringify(query)}`,
        ).toEqual(referenceFilter(snap.deals, stage, query).map((d) => d.id));
      }
    }
  });

  test('matchesFilter keeps the stage / tag / outcome semantics', () => {
    const unique = snap.deals.find((d) => d.tag === 'UNIQUE');
    const normal = snap.deals.find((d) => d.tag === 'NORMAL');
    if (unique) expect(matchesFilter(unique, 'unique')).toBe(true);
    if (normal) expect(matchesFilter(normal, 'unique')).toBe(false);
    for (const d of snap.deals) {
      expect(matchesFilter(d, 'all')).toBe(true);
      expect(matchesFilter(d, 'approval')).toBe(d.stage === 'approval');
      expect(matchesFilter(d, 'sent')).toBe(d.stage === 'sent');
      expect(matchesFilter(d, 'closed')).toBe(d.stage === 'closed');
      expect(matchesFilter(d, 'won')).toBe(d.outcome === 'won');
      expect(matchesFilter(d, 'lost')).toBe(d.outcome === 'lost');
    }
  });

  test('parseDealQuery splits the leading token from the free text', () => {
    expect(parseDealQuery('  /unique  acme  ')).toEqual({ token: '/unique', tokenFilter: 'unique', text: 'acme' });
    expect(parseDealQuery('/approval')).toEqual({ token: '/approval', tokenFilter: 'approval', text: '' });
    expect(parseDealQuery('/unknown acme')).toEqual({ token: '/unknown', tokenFilter: null, text: 'acme' });
    expect(parseDealQuery('  Acme  ')).toEqual({ token: null, tokenFilter: null, text: 'acme' });
  });
});

describe('the board logic lives in the hook, not in DealBoard (M-9)', () => {
  const board = readFileSync(path.join(process.cwd(), 'components', 'brand-deals', 'DealBoard.tsx'), 'utf8');
  const hook = readFileSync(path.join(process.cwd(), 'components', 'brand-deals', 'use-deal-board.ts'), 'utf8');
  const both = board + hook;

  test('DealBoard consumes useDealBoard instead of re-declaring the state', () => {
    expect(board).toMatch(/import\s*\{[^}]*useDealBoard[^}]*\}\s*from\s*'\.\/use-deal-board'/);
    expect(board).toContain('useDealBoard(initial)');
    expect(board).toContain('parseDealQuery(query)');
  });

  test('only one 30 s poll exists across the pair, and it is the hook’s', () => {
    const polls = both.match(/setInterval\(refresh,\s*30_000\)/g) ?? [];
    expect(polls).toHaveLength(1);
    expect(hook).toContain('setInterval(refresh, 30_000)');
  });

  test('DealBoard no longer defines the filter predicates or the token map', () => {
    expect(board).not.toContain('matchesFilter');
    expect(board).not.toContain('tokenFilter');
    expect(board).not.toContain('textQuery');
    expect(board).not.toMatch(/setInterval\(\s*\(\)\s*=>\s*setNow/);
    expect(hook).toContain('setInterval(() => setNow(Date.now()), 1000)');
  });

  test('lint:ci stays a ratchet at or below the current measured count', () => {
    const pkg = JSON.parse(readFileSync(path.join(process.cwd(), 'package.json'), 'utf8')) as {
      scripts: Record<string, string>;
    };
    const cap = Number(/--max-warnings\s+(\d+)/.exec(pkg.scripts['lint:ci'] ?? '')?.[1] ?? NaN);
    expect(Number.isFinite(cap)).toBe(true);
    // 695 is the count measured when the ratchet was lowered from 700. It may
    // only ever decrease; a raise re-opens the finding.
    expect(cap).toBeLessThanOrEqual(695);
  });
});
