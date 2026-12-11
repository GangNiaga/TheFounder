import type { MetadataRoute } from 'next';
import { BRAND } from '@/lib/brand';

export default function manifest(): MetadataRoute.Manifest {
  const isFndr = BRAND.name === 'FNDR';
  return {
    name: isFndr ? 'FNDR — Founder' : BRAND.name,
    short_name: BRAND.name,
    description: BRAND.description ?? 'Personal operating system and AI agent command center',
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: 'black',
    theme_color: 'black',
    icons: isFndr
      ? [
          { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
          { src: BRAND.mark, sizes: 'any', type: 'image/svg+xml' },
        ]
      : [{ src: BRAND.mark, sizes: 'any', type: BRAND.mark.endsWith('.svg') ? 'image/svg+xml' : 'image/png' }],
  };
}
