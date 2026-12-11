# FNDR brand system

FNDR means Founder. It is the visible product identity for the Founder operating
system and AI agent command center. This document is the current production
authority; the earlier `replica/brand.md` and `replica/surface-map.md` audits are
historical records only.

## Identity architecture

Use the simplest mark that remains legible in its context:

| Asset | Role | Production file |
| --- | --- | --- |
| Square F monogram | Favicon, collapsed rail, compact brand positions | `public/brand/fndr-mark.svg` |
| FNDR wordmark | Expanded sidebar and horizontal brand positions | `public/brand/fndr-wordmark.svg` |
| FNDR plus FOUNDER lockup | Large login and standalone brand surfaces | `public/brand/fndr-lockup.svg` |
| Reversed monogram | Dark surfaces where CSS inversion is inappropriate | `public/brand/fndr-mark-reverse.svg` |
| Reversed wordmark | Dark surfaces where CSS inversion is inappropriate | `public/brand/fndr-wordmark-reverse.svg` |
| Reversed lockup | Dark surfaces where CSS inversion is inappropriate | `public/brand/fndr-lockup-reverse.svg` |

The favicon is `app/icon.svg`: a white monogram on a black rounded square. The
six transparent assets above contain vector paths only. Do not replace them with
font-dependent SVG text, embedded raster images, screenshots or the supplied
reference JPEG. Preserve the custom curved R leg and the diagonal terminal in
the monogram.

## Geometry and clear space

- Monogram viewBox: `0 0 64 64`.
- Wordmark viewBox: `0 0 830 220`.
- Lockup viewBox: `0 0 830 312`.
- Preserve each aspect ratio. Never stretch, crop, redraw or add a background
  rectangle to the transparent assets.
- Keep external clear space of at least one quarter of the rendered monogram
  width around any variant. The viewBox is not a substitute for layout spacing.
- Do not place copy, borders or controls inside that clear space.

## Responsive use

- Expanded sidebar: wordmark, normally 112px wide; 88px in the narrow expanded
  container.
- Collapsed rail: monogram only. Do not shrink the full wordmark into the rail.
- Large login surfaces: lockup at 320px wide, with `max-width: 100%` overflow
  protection. Use the wordmark instead for new slots below 320px; the thin
  FOUNDER descriptor is not intended for 160-180px rendering.
- Brands without wordmark or lockup assets retain their original single-mark
  fallback. Do not force FNDR artwork into the private GladOS identity.

Verification sizes for the monogram are 16, 24, 32, 48 and 128px. Use 16px only
for favicon-scale rendering, 24px and 32px for compact UI checks, and 48px and
128px for shape and curve inspection. Inspect the wordmark and lockup separately
at their actual responsive widths; a monogram check does not prove descriptor
legibility.

## Color and themes

The primary artwork is monochrome black, with white reversed variants. Existing
application surfaces use scoped FNDR selectors rooted at `data-brand="fndr"`:

- Dark grounds invert the black source artwork to white.
- `data-ground="white"` keeps the source artwork black.
- Do not apply a global invert filter to other brand assets or interface icons.
- Use reversed files directly in static or export contexts where CSS filters are
  unavailable or undesirable.

The existing application color, typography and spacing tokens remain unchanged
by this identity pass. Component colors must continue to resolve through tokens
in `app/globals.css`; monochrome static SVG geometry is the explicit exception.

## Accessibility

- The sidebar home link has the accessible name `FNDR home`. Its image uses an
  empty alt attribute because the containing link already supplies the name.
- A standalone large lockup uses alt text `FNDR — Founder`.
- The favicon title is `FNDR`.
- Do not repeat the same announcement through both a labelled link and a
  non-empty image alt attribute.
- Preserve visible keyboard focus on the home link. Brand artwork is not a
  substitute for a control label or focus indicator.

## Runtime compatibility

Visible branding and internal compatibility identifiers are deliberately
separate:

- Canonical internal `BRAND.id`: `thefounder`.
- Unset, `fndr`, `founderos`, `thefounder` and unknown selectors resolve to FNDR.
- Explicit `glados` remains the private legacy GladOS identity.
- Keep `GLADOS_BRAND`, `glados_session`, `glados.db`, `--gl-*` tokens,
  `founderos/` imports, storage paths and existing appearance values unchanged.
- Do not rename the repository, clone URL, local checkout path or remote as part
  of an asset rebrand.

## Paperclip and agent compatibility

The cockpit issue title is `FNDR Cockpit`. The exact legacy alias
`Founder OS Cockpit` must remain recognized. Migration rules are intentionally
conservative:

- Match exact titles only; never use fuzzy title matching.
- Reuse the existing issue ID even when the best-effort identity PATCH fails.
- Prefer the current FNDR issue when current and legacy duplicates coexist.
- Do not auto-merge duplicate threads, reopen closed issues or overwrite an
  operator-edited description.

Failover comments render with `[FNDR failover]`. Deduplication must also
recognize `[Founder OS failover]`, using the complete marker rather than the
prefix alone, so existing history is not posted twice.

Conductor retains its separate abstract agent symbol. It is not the FNDR product
mark and must not be replaced by the monogram.

## Legal and provenance

Preserve the FounderOS and TheFounder copyright notices and add the FNDR notice;
do not replace earlier notices. Preserve upstream MIT and source attribution,
including the documented FounderOS-DEMO provenance. Historical audit files may
be marked superseded, but their provenance and private or denylisted historical
details must not be silently rewritten.

A logo implementation review is not a trademark clearance search. Creative
acceptance remains with the operator, and visual claims require actual browser
inspection at the sizes and themes above.
