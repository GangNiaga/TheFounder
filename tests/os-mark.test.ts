import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { readAllCss } from './helpers/css-corpus';

const read = (p: string) => (p.endsWith('globals.css') ? readAllCss() : readFileSync(join(process.cwd(), p), 'utf8'));

/**
 * Branding : the sidebar and the icon rail brand with the
 * GladOS flag mark (the glyph cropped from the GladOS lockup, white on
 * transparent) served from /public via next/image. The glow is CSS
 * (.os-mark), never baked into the asset. The 2026-08-13 wordmark raster and
 * the maintainer's ring-S OsMark are retired.
 */
describe('branding', () => {
  test('the one sidebar DOM (every width) delegates its responsive artwork to the brand component', () => {
    const sidebar = read('components/Sidebar.tsx');
    const artwork = read('components/SidebarBrand.tsx');
    expect(sidebar).toContain('<SidebarBrand brand={brand} ui={ui} />');
    expect(artwork.split('src={mark}').length - 1).toBe(2);
    expect(artwork).toContain('src={wordmark}');
    expect(artwork).toContain("import Image from 'next/image'");
    expect(artwork).not.toContain('glados-wordmark');
    expect(artwork).not.toContain('os-rail-mark');
    expect(artwork).not.toContain('GLADOS');
    expect(artwork).not.toContain('OsMark');
  });

  test('the mark asset ships with the app and the glow lives in CSS', () => {
    expect(existsSync(join(process.cwd(), 'public/brand/glados-mark.png'))).toBe(true);
    expect(existsSync(join(process.cwd(), 'public/brand/founderos-mark.png'))).toBe(true);
    const css = read('app/globals.css');
    expect(css).toContain('.os-mark {');
    expect(css).toMatch(/\.os-mark \{[^}]*drop-shadow/);
    expect(css).not.toContain('.os-rail-mark');
  });

  test('the retired ring mark is fully gone', () => {
    expect(existsSync(join(process.cwd(), 'components/OsMark.tsx'))).toBe(false);
  });
});

describe('brand per deployment', () => {
  test('unset shows the client product; glados shows the operator\'s own', async () => {
    const { brandFor } = await import('@/lib/brand');
    expect(brandFor(undefined).name).toBe('FNDR');
    expect(brandFor('').mark).toBe('/brand/fndr-mark.svg');
    expect(brandFor(' GladOS ').name).toBe('GladOS');
    expect(brandFor('glados').mark).toBe('/brand/glados-mark.png');
  });
});
