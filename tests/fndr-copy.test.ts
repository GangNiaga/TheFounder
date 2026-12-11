import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { STYLE_LABELS } from '@/lib/appearance';

const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

describe('FNDR visible copy and compatibility', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  test('the client appearance is FNDR Monolith while internal defaults stay stable', () => {
    expect(STYLE_LABELS.legacy).toBe('FNDR Monolith');
    expect(STYLE_LABELS.classic).toBe('Classic');
  });

  test('private GladOS retains its historical Legacy appearance label', async () => {
    vi.stubEnv('GLADOS_BRAND', 'glados');
    vi.resetModules();
    const { STYLE_LABELS: privateLabels } = await import('@/lib/appearance');
    expect(privateLabels.legacy).toBe('Bennett Legacy');
  });

  test('the appearance explanation uses the FNDR product name', () => {
    expect(read('components/AppearancePicker.tsx')).toContain('FNDR Monolith: JetBrains Mono');
  });

  test('demo and sample copy use FNDR without renaming internal campaign IDs', () => {
    const social = read('app/social/page.tsx');
    const companySource = read('lib/demo/company.ts');
    const company = JSON.parse(read('lib/demo/company.json')) as { business: { AD_CAMPAIGNS: { id: string; name: string }[] } };
    const campaign = company.business.AD_CAMPAIGNS.find((item) => item.id === 'camp-thefounder');
    expect(social).toContain('FNDR walkthrough');
    expect(companySource).toContain('x FNDR partnership');
    expect(campaign?.name).toBe('FNDR · cold');
  });

  test('upcoming demo roadmap uses FNDR while retaining its stable item ID', () => {
    const company = JSON.parse(read('lib/demo/company.json')) as {
      reference: { ROADMAP_ITEMS: { id: string; description: string }[] };
    };
    const authRoadmap = company.reference.ROADMAP_ITEMS.find((item) => item.id === 'rm-auth');

    expect(authRoadmap?.description).toBe('Reach FNDR on the host from anywhere, safely.');
    expect(read('lib/demo/seed-v1.ts')).toContain("description: 'Reach FNDR on the host from anywhere, safely.'");
  });

  test('startup and development audit copy follow the active FNDR identity', () => {
    expect(read('scripts/serve.mjs')).toContain("? 'GladOS' : 'FNDR'");

    for (const path of ['app/dev/l-kit/LegacyKitSpecimen.tsx', 'app/dev/l-kit/page.tsx']) {
      expect(read(path)).toContain('STYLE_LABELS.legacy');
    }
    expect(read('app/dev/l-kit/LegacyKitSpecimen.tsx')).not.toContain('eyebrow="Kit · Bennett Legacy · specimen"');
    expect(read('app/dev/l-kit/page.tsx')).not.toContain('eyebrow="This specimen renders under the Bennett Legacy style.');

    const frames = read('scripts/lab-frames.mjs');
    expect(frames).toContain("label: 'FNDR Monolith'");
    expect(frames).toContain("label: 'FNDR Daylight'");
  });
});
