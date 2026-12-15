import Image from 'next/image';
import type { ReactNode } from 'react';
import { BRAND, type Brand } from '@/lib/brand';

export interface BrandLockupProps {
  brand?: Brand;
  className?: string;
  width?: number;
  fallback?: ReactNode;
}

/** Large brand lockup with an explicit legacy fallback for other deployments. */
export function BrandLockup({ brand = BRAND, className, width = 320, fallback = null }: BrandLockupProps) {
  if (!brand.lockup) return fallback;
  return (
    <Image
      src={brand.lockup}
      alt={brand.name === 'FNDR' ? `FNDR ${String.fromCharCode(0x2014)} Founder` : brand.name}
      width={width}
      height={Math.round((width * 312) / 830)}
      preload
      fetchPriority="high"
      className={['brand-lockup', className].filter(Boolean).join(' ')}
    />
  );
}
