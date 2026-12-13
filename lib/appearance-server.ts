/**
 * Server half of the appearance model (SPEC S00 FR-2, FR-15). Kept apart from
 * lib/appearance.ts because next/headers may only be imported by server code.
 *
 * Reading the cookie opts the caller into dynamic rendering. The root layout
 * reads it once for the <html> attributes, and pages that fork trees (for
 * example app/finances/page.tsx) read it again through `getAppearance()`. The
 * cookie read itself is wrapped in React's `cache()`, so every caller inside one
 * request shares a single `cookies()` read instead of parsing the header again.
 */
import { cache } from 'react';
import { cookies } from 'next/headers';
import { APPEARANCE_COOKIE, parseAppearanceCookie, resolveAppearance, type Appearance, type AppliedAppearance } from './appearance';

/**
 * The stored choice itself (Settings needs the stored mode, which may be
 * `system`, and the accent kept while the style is Classic).
 *
 * Async because Next 15 deprecated and Next 16 removed the synchronous shim on
 * `cookies()` (node_modules/next/dist/docs/app/guides/upgrading/version-16.md,
 * "Async Request APIs (Breaking change)").
 *
 * `cache()` is per-request: outside a render (tests, build-time tooling) it
 * calls straight through, and inside one request the cookie cannot change, so
 * the memo is always correct.
 */
export const getStoredAppearance = cache(async (): Promise<Appearance> => {
  let raw: string | undefined;
  try {
    raw = (await cookies()).get(APPEARANCE_COOKIE)?.value;
  } catch {
    raw = undefined; // outside a request (build-time tooling): defaults
  }
  return parseAppearanceCookie(raw);
});

/**
 * The applied appearance as the server can know it: the cookie's three axes,
 * `system` rendered as dark (edge 4), and the Classic theme as the default
 * (localStorage is client-only; the head script corrects both before paint).
 */
export async function getAppearance(): Promise<AppliedAppearance> {
  return resolveAppearance(await getStoredAppearance());
}
