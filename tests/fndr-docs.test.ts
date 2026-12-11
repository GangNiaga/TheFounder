import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';

const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');
const json = <T>(path: string): T => JSON.parse(read(path)) as T;

describe('FNDR package, documentation and legal metadata', () => {
  test('package and lockfile names stay synchronized', () => {
    const pkg = json<{ name: string; description: string }>('package.json');
    const lock = json<{ name: string; packages: Record<string, { name?: string }> }>('package-lock.json');
    expect(pkg.name).toBe('fndr');
    expect(pkg.description).toContain('FNDR');
    expect(lock.name).toBe(pkg.name);
    expect(lock.packages[''].name).toBe(pkg.name);
  });

  test('README uses FNDR without inventing a new repository URL or local path', () => {
    const readme = read('README.md');
    expect(readme).toMatch(/^# FNDR\b/);
    expect(readme).toContain('git clone https://github.com/GangNiaga/TheFounder.git');
    // `git clone …/TheFounder.git` creates a directory named TheFounder — the
    // pre-rename `cd FounderOS` told a first-time reader to cd into nothing.
    expect(readme).toContain('cd TheFounder');
  });

  test('agent guidance distinguishes visible FNDR from the compatibility ID', () => {
    for (const path of ['CLAUDE.md', 'AGENTS.md']) {
      const source = read(path);
      expect(source).toContain('FNDR');
      expect(source).toContain('thefounder');
    }
  });

  test('the license adds FNDR while preserving both earlier notices', () => {
    const license = read('LICENSE');
    expect(license).toContain('Copyright (c) 2026 FNDR');
    expect(license).toContain('Copyright (c) 2026 FounderOS');
    expect(license).toContain('Copyright (c) 2026 TheFounder');
  });

  test('historical brand audits point to the current FNDR authority', () => {
    for (const path of ['replica/brand.md', 'replica/surface-map.md']) {
      expect(read(path)).toMatch(/^> \*\*Superseded[^\n]*docs\/brand\/FNDR\.md/);
    }
  });

  test('the brand guide covers production assets, accessibility and compatibility', () => {
    expect(existsSync(join(process.cwd(), 'docs/brand/FNDR.md'))).toBe(true);
    const guide = read('docs/brand/FNDR.md');
    for (const asset of ['fndr-mark.svg', 'fndr-wordmark.svg', 'fndr-lockup.svg', 'fndr-mark-reverse.svg', 'fndr-wordmark-reverse.svg', 'fndr-lockup-reverse.svg']) {
      expect(guide).toContain(asset);
    }
    expect(guide).toContain('FNDR — Founder');
    expect(guide).toContain('FNDR home');
    expect(guide).toMatch(/16[^\n]*24[^\n]*32[^\n]*48[^\n]*128/);
    for (const compatibility of ['thefounder', 'Founder OS Cockpit', '[FNDR failover]', '[Founder OS failover]', 'Conductor']) {
      expect(guide).toContain(compatibility);
    }
  });
});
