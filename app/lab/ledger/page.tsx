import { renderLab, type SearchParams } from '../_render';

export const dynamic = 'force-dynamic';

/** Content Lab v2, Ledger (01 section 12). */
export default async function LabLedgerPage({ searchParams: searchParamsPromise }: { searchParams?: Promise<SearchParams> }) {
  const searchParams = (await searchParamsPromise) ?? {};
  return renderLab('ledger', searchParams);
}
