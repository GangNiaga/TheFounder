import { z } from 'zod';

/**
 * The read window for list endpoints.
 *
 * Every list route used to answer with the whole table, which is fine for the
 * tables that never grow and a slow leak for the ones that do (social posts,
 * agents' run history). One shared window keeps the contract identical across
 * routes: `?limit=` and `?offset=`, both optional, both clamped. `total` comes
 * back alongside the page so a client can tell "this is everything" from
 * "this is the first 500" instead of guessing.
 */
export const DEFAULT_LIST_LIMIT = 500;
export const MAX_LIST_LIMIT = 2000;

const QuerySchema = z.object({
  limit: z.coerce.number().int().positive().optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

export type ListWindow = { limit: number; offset: number };

export function readListWindow(request?: Request): ListWindow {
  if (!request) return { limit: DEFAULT_LIST_LIMIT, offset: 0 };
  const params = new URL(request.url).searchParams;
  const parsed = QuerySchema.safeParse({
    limit: params.get('limit') ?? undefined,
    offset: params.get('offset') ?? undefined,
  });
  if (!parsed.success) return { limit: DEFAULT_LIST_LIMIT, offset: 0 };
  return {
    limit: Math.min(parsed.data.limit ?? DEFAULT_LIST_LIMIT, MAX_LIST_LIMIT),
    offset: parsed.data.offset ?? 0,
  };
}

/** The page plus the size of the whole list, so truncation is visible. */
export function page<T>(rows: readonly T[], w: ListWindow): { rows: T[]; total: number } {
  return { rows: rows.slice(w.offset, w.offset + w.limit), total: rows.length };
}
