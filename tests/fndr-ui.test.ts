import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { readAllCss } from './helpers/css-corpus';
import { renderWithRouter } from './helpers/render-client';
import { BrandLockup } from '@/components/BrandLockup';
import { LegacySideHead } from '@/components/legacy/Shell';
import { SidebarBrand } from '@/components/SidebarBrand';
import { brandFor } from '@/lib/brand';

const read = (path: string) => (path.endsWith('globals.css') ? readAllCss() : readFileSync(join(process.cwd(), path), 'utf8'));

vi.mock('next/font/local', () => ({ default: () => ({ variable: 'font-test' }) }));

describe('FNDR metadata and manifest', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('GLADOS_BRAND', '');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  test('the web manifest exposes FNDR and its vector icons', async () => {
    const { default: manifest } = await import('@/app/manifest');
    expect(manifest()).toMatchObject({
      name: 'FNDR — Founder',
      short_name: 'FNDR',
      description: 'FNDR — Founder operating system and AI agent command center',
      start_url: '/',
      display: 'standalone',
      icons: [
        { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
        { src: '/brand/fndr-mark.svg', sizes: 'any', type: 'image/svg+xml' },
      ],
    });
  });

  test('root metadata factory uses the FNDR description and social identity', async () => {
    const { metadataForBrand } = await import('@/lib/brand-metadata');
    const { brandFor } = await import('@/lib/brand');
    expect(metadataForBrand(brandFor(undefined))).toMatchObject({
      title: 'FNDR',
      applicationName: 'FNDR',
      description: 'FNDR — Founder operating system and AI agent command center',
      manifest: '/manifest.webmanifest',
      openGraph: {
        title: 'FNDR',
        siteName: 'FNDR',
        description: 'FNDR — Founder operating system and AI agent command center',
        type: 'website',
      },
    });
  });
});

describe('FNDR responsive component artwork', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('GLADOS_BRAND', '');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  test('the sidebar supplies a wordmark for expanded mode and a monogram for rail mode', async () => {
    const html = renderWithRouter(
      createElement(SidebarBrand, {
        brand: { name: 'FNDR', mark: '/brand/fndr-mark.svg', wordmark: '/brand/fndr-wordmark.svg' },
        ui: 'classic',
      }),
    );
    expect(html).toContain('aria-label="FNDR home"');
    expect(html).toContain('fndr-wordmark.svg');
    expect(html).toContain('fndr-mark.svg');
    expect(html).toContain('os-wordmark');
    expect(html).toContain('os-mark-rail');
    expect(html).toContain('alt=""');
  });

  test('the actual Legacy sidebar uses responsive FNDR artwork and an explicit home name', () => {
    const html = renderWithRouter(createElement(LegacySideHead));

    expect(html).toContain('aria-label="FNDR home"');
    expect(html).toContain('fndr-wordmark.svg');
    expect(html).toContain('os-wordmark');
    expect(html).toContain('os-mark-rail');
    expect(html).toContain('alt=""');
    expect(html).not.toContain('l-side-name">FNDR');
  });

  test('private GladOS Legacy navigation retains its original artwork and gains a unique home name', async () => {
    vi.stubEnv('GLADOS_BRAND', 'glados');
    vi.resetModules();
    const { LegacySideHead: GladOSSideHead } = await import('@/components/legacy/Shell');
    const html = renderWithRouter(createElement(GladOSSideHead));

    expect(html).toContain('aria-label="GladOS home"');
    expect(html).toContain('l-side-name">GladOS');
    expect(html).toContain('alt=""');
    expect(html).not.toContain('fndr-wordmark.svg');
  });

  test('the large lockup uses legible desktop sizing and FNDR — Founder alternative text', async () => {
    const html = renderToStaticMarkup(createElement(BrandLockup));
    const css = read('app/globals.css');

    expect(html).toContain('fndr-lockup.svg');
    expect(html).toContain('alt="FNDR — Founder"');
    expect(html).toContain('width="320"');
    expect(css).toContain('.kg-login-lockup { width: 320px; }');
    expect(css).toContain('.l-login-lockup {\n  width: 320px;\n}');
    for (const path of ['components/LoginForm.tsx', 'app/login/page.tsx']) {
      expect(read(path)).not.toContain('className="mb-4 block h-auto w-40"');
    }
  });

  test('the large lockup preloads at high fetch priority for LCP', () => {
    const html = renderToStaticMarkup(createElement(BrandLockup));
    const source = read('components/BrandLockup.tsx');

    expect(html).toContain('fetchPriority="high"');
    expect(html).not.toContain('loading="lazy"');
    expect(source).toContain('preload');
    expect(source).not.toMatch(/\bpriority\b/);
  });

  test('brand artwork stays visible in Forced Colors Mode', () => {
    const css = read('app/globals.css');
    const layout = read('app/layout.tsx');

    expect(layout).toContain('id="fndr-canvas-text"');
    expect(layout).toContain('floodColor="CanvasText"');
    expect(css).toContain('@media (forced-colors: active)');
    expect(css).toContain('filter: url(#fndr-canvas-text);');
  });

  test('legacy controls keep an outline focus indicator in Forced Colors Mode', () => {
    const css = read('app/globals.css');

    expect(css).toMatch(
      /@media \(forced-colors: active\)\s*\{\s*\.l-pressable:focus-visible\s*\{[^}]*outline:\s*2px solid Highlight;[^}]*outline-offset:\s*2px;/,
    );
  });

  test('brands without a lockup keep their original fallback', () => {
    const html = renderToStaticMarkup(createElement(BrandLockup, { brand: brandFor('glados'), fallback: createElement('span', null, 'Private legacy mark') }));
    expect(html).toBe('<span>Private legacy mark</span>');
  });
});
