/**
 * The product name and mark this deployment shows. One codebase ships as two
 * products: the operator's own instance (GLADOS_BRAND=glados) and the
 * invite-only client build, which is the default so a fresh clone needs no
 * setting. next.config.mjs inlines GLADOS_BRAND at build, so this reads the
 * same on the server and in the browser.
 */
export type Brand = {
  id: 'glados' | 'founderos' | 'thefounder';
  name: string;
  title: string;
  mark: string;
  wordmark?: string;
  lockup?: string;
  description?: string;
};

const FNDR = {
  name: 'FNDR',
  title: 'FNDR',
  mark: '/brand/fndr-mark.svg',
  wordmark: '/brand/fndr-wordmark.svg',
  lockup: '/brand/fndr-lockup.svg',
  description: 'FNDR — Founder operating system and AI agent command center',
} as const;

const BRANDS: Record<Brand['id'], Brand> = {
  glados: { id: 'glados', name: 'GladOS', title: 'GLADOS', mark: '/brand/glados-mark.png' },
  founderos: { id: 'founderos', ...FNDR },
  thefounder: { id: 'thefounder', ...FNDR },
};

export function brandFor(raw: string | undefined): Brand {
  const key = raw?.trim().toLowerCase();
  if (key === 'glados') return BRANDS.glados;
  // FNDR is the visible identity for unset, `fndr`, and legacy client aliases.
  // Keep the canonical internal ID so appearance/setup behavior stays unchanged.
  return BRANDS.thefounder;
}

/** The client-facing builds: upstream 'founderos' and this fork's 'thefounder'. */
export function isClientBrand(id: Brand['id']): boolean {
  return id === 'founderos' || id === 'thefounder';
}

export const BRAND: Brand = brandFor(process.env.GLADOS_BRAND);
