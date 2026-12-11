import Image from 'next/image';
import Link from 'next/link';

export interface SidebarBrandProps {
  brand: {
    name: string;
    mark: string;
    wordmark?: string;
  };
  ui?: 'classic' | 'glados' | 'legacy';
}

/** Responsive home lockup: wordmark when labelled, monogram in the icon rail. */
export function SidebarBrand({ brand }: SidebarBrandProps) {
  const { name, mark, wordmark } = brand;
  return (
    <Link href="/" className="os-mark-link" title={name} aria-label={`${name} home`}>
      {wordmark ? (
        <>
          <Image src={mark} alt="" width={30} height={30} priority className="os-mark os-mark-rail" />
          <Image src={wordmark} alt="" width={112} height={30} priority className="os-mark os-wordmark" />
        </>
      ) : (
        <Image src={mark} alt="" width={56} height={42} priority className="os-mark" />
      )}
    </Link>
  );
}
