import type { Metadata } from 'next';
import type { Brand } from './brand';

const DEFAULT_DESCRIPTION = 'Personal operating system and AI agent command center';

/** Root metadata derived from the same deployment identity as the visible shell. */
export function metadataForBrand(brand: Brand): Metadata {
  const description = brand.description ?? DEFAULT_DESCRIPTION;
  return {
    title: brand.title,
    applicationName: brand.name,
    description,
    manifest: '/manifest.webmanifest',
    openGraph: {
      title: brand.title,
      siteName: brand.name,
      description,
      type: 'website',
    },
  };
}
