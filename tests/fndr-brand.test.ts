import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { brandFor, isClientBrand } from '@/lib/brand';

const root = process.cwd();
const asset = (name: string) => join(root, 'public', 'brand', name);
const readAsset = (name: string) => readFileSync(asset(name), 'utf8');

describe('FNDR brand selection', () => {
  test.each([undefined, '', 'fndr', ' FNDR ', 'founderos', 'thefounder', 'unknown'])(
    '%s resolves to the canonical FNDR client identity',
    (raw) => {
      expect(brandFor(raw)).toEqual({
        id: 'thefounder',
        name: 'FNDR',
        title: 'FNDR',
        mark: '/brand/fndr-mark.svg',
        wordmark: '/brand/fndr-wordmark.svg',
        lockup: '/brand/fndr-lockup.svg',
        description: 'FNDR — Founder operating system and AI agent command center',
      });
    },
  );

  test('explicit glados selection preserves the private legacy identity', () => {
    expect(brandFor(' GladOS ')).toEqual({
      id: 'glados',
      name: 'GladOS',
      title: 'GLADOS',
      mark: '/brand/glados-mark.png',
    });
    expect(isClientBrand(brandFor('glados').id)).toBe(false);
    expect(isClientBrand(brandFor('fndr').id)).toBe(true);
  });
});

describe('FNDR production artwork', () => {
  const variants = ['lockup', 'wordmark', 'mark'].flatMap((name) => [`fndr-${name}.svg`, `fndr-${name}-reverse.svg`]);

  test.each(variants)('%s is a responsive font-independent vector with no raster or background rectangle', (name) => {
    expect(existsSync(asset(name)), `${name} must ship in public/brand`).toBe(true);
    const svg = readAsset(name);
    expect(svg).toMatch(/^<svg\b/);
    expect(svg).toMatch(/\bviewBox="0 0 \d+ \d+"/);
    expect(svg).not.toMatch(/<(?:text|image)\b|font-family|\.jpe?g|\.png/i);
    expect(svg).not.toMatch(/<rect\b/i);
    expect(svg).toMatch(/<title\b[^>]*>FNDR/);
  });

  test.each([
    ['fndr-wordmark.svg', '0 0 830 220'],
    ['fndr-wordmark-reverse.svg', '0 0 830 220'],
    ['fndr-lockup.svg', '0 0 830 312'],
    ['fndr-lockup-reverse.svg', '0 0 830 312'],
    ['fndr-mark.svg', '0 0 64 64'],
    ['fndr-mark-reverse.svg', '0 0 64 64'],
  ])('%s uses its tight responsive viewBox', (name, viewBox) => {
    expect(readAsset(name)).toContain(`viewBox="${viewBox}"`);
  });

  test('the favicon uses the simplified monogram rather than tiny text', () => {
    const svg = readFileSync(join(root, 'app', 'icon.svg'), 'utf8');
    expect(svg).toContain('viewBox="0 0 64 64"');
    expect(svg).toMatch(/<rect\b[^>]*rx="14"/);
    expect(svg).toMatch(/<path\b/);
    expect(svg).not.toMatch(/<text\b|font-family|>OS</i);
  });
});
