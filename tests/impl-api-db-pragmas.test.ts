import { describe, expect, test } from 'vitest';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { openDb } from '@/lib/db';

/**
 * M-7: openDb must state its concurrency and integrity settings rather than
 * inherit them from the driver — two writers must wait, not fail with
 * SQLITE_BUSY, and every `REFERENCES` clause must actually be enforced.
 *
 * The FK probe before enabling this returned zero orphans on data/glados.db and
 * demo-data/glados.db (76 tables, 5 constraints), so enforcement cannot reject
 * data that already exists; retires only drop `domains`/`personas`, which no
 * constraint references, and the demo reset disables FKs on its own connection.
 */
const source = readFileSync(path.join(process.cwd(), 'lib/db.ts'), 'utf8');

describe('openDb pragmas', () => {
  test('sets a 5s busy timeout and enables foreign keys on every connection', () => {
    expect(source).toMatch(/db\.pragma\('busy_timeout = 5000'\)/);
    expect(source).toMatch(/db\.pragma\('foreign_keys = ON'\)/);
    // Both are set before any DDL or migration runs, so nothing is applied
    // against an unenforced schema.
    expect(source.indexOf("db.pragma('foreign_keys = ON')")).toBeLessThan(source.indexOf('db.exec(DDL)'));
  });

  test('foreign keys are actually enforced by the facade connection', () => {
    const db = openDb(':memory:');
    try {
      db.departments.insert({ id: 'dept-1', name: 'Sales', slug: 'sales', tagline: '', color: '#fff', order: 1 });
      const agent: {
        id: string;
        departmentId: string;
        name: string;
        role: string;
        status: 'active' | 'idle' | 'training' | 'planned';
        tier: 'lead' | 'specialist' | 'worker';
        description: string;
        model: string;
        tools: string[];
        parentId: string | null;
        instance: string;
      } = {
        id: 'agent-1',
        departmentId: 'dept-1',
        name: 'Scout',
        role: '',
        status: 'active',
        tier: 'worker',
        description: '',
        model: '',
        tools: [],
        parentId: null,
        instance: 'builtin',
      };

      db.agents.insert(agent);
      expect(db.agents.all().map((a) => a.id)).toContain('agent-1');

      expect(() => db.agents.insert({ ...agent, id: 'agent-2', departmentId: 'dept-missing' })).toThrow(
        /FOREIGN KEY constraint failed/,
      );
      expect(db.agents.all().map((a) => a.id)).not.toContain('agent-2');
    } finally {
      db.close();
    }
  });

  test('a file-backed open is WAL with a clean schema', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'impl-db-'));
    const db = openDb(path.join(dir, 'glados.db'));
    try {
      expect(db.journalMode()).toBe('wal');
      expect(db.departments.all()).toEqual([]);
    } finally {
      db.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
