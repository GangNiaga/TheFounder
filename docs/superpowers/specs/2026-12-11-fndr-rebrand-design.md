# FNDR Rebrand Design

## Intent

Replace the user-facing FounderOS/TheFounder identity with **FNDR**, meaning **Founder**, while preserving existing workspaces, appearance choices, private GladOS behavior, Paperclip history and legal attribution. The operator explicitly requested implementation of the reviewed recommendations with autonomous execution and no questions.

## Goals

- Produce a production logo system from the supplied visual direction: full `FNDR + FOUNDER` lockup, `FNDR` wordmark, square F monogram, favicon and reversed variants.
- Use transparent, tightly cropped SVG geometry with no font dependency and no clipped lettering.
- Make FNDR the default visible name, browser title, metadata, package identity and demo identity.
- Render the lockup on large login surfaces, wordmark in the expanded Classic/GladOS sidebar, and monogram in compact/rail/Legacy contexts.
- Preserve existing `Brand['id']` behavior and accept `fndr` plus legacy client aliases.
- Migrate the visible Paperclip cockpit to `FNDR Cockpit` without creating a duplicate issue or losing its existing thread.
- Recognize both FNDR and Founder OS failover markers during deduplication.
- Rename the visible Legacy appearance label to `FNDR Monolith` for client builds.
- Document asset usage, accessibility, compatibility keys and Conductor symbol ownership.
- Add regression coverage and perform typecheck, tests and real visual verification.

## Non-goals

- Renaming the repository, directory, remote, `founderos/` imports, cookies, database files, CSS token families or environment-variable names.
- Introducing a new behavior-bearing `BRAND.id='fndr'` in this pass.
- Rewriting historical external posts, deleting legacy artwork or removing upstream copyright/attribution.
- Replacing the abstract Conductor agent emblem with the product logo.
- Installing dependencies, changing the framework, committing, pushing or publishing.
- Addressing unrelated findings from the earlier comprehensive code review.

## Constraints

- Preserve unrelated working-tree changes; inspect before every overwrite.
- Never read or copy `.env`, credentials or private `data/` content.
- No emojis in UI; every component color must use existing tokens. Static SVG artwork may contain its own monochrome geometry.
- Keep `GLADOS_BRAND`, `glados_session`, `glados.db`, `--gl-*`, `--g-*` and `--l-*` identifiers unchanged.
- Run `npm test` and `npm run typecheck`; do not claim success if either remains unverified or red.
- No commit or push without explicit operator authorization.

## Approaches

### Chosen: compatibility-first FNDR identity

Keep `thefounder` as the canonical internal compatibility ID, change its visible fields and assets to FNDR, map `fndr`/`founderos`/unset to that identity, and reserve explicit `glados` for the private legacy build. Extend brand metadata with optional lockup/wordmark assets so other brand variants keep their existing rendering.

This has the smallest behavioral blast radius and preserves existing appearance and setup branches.

### Rejected: introduce `fndr` as a new internal ID everywhere

This would require synchronized changes across appearance, setup, instance checks, tests and deployment configuration. Missing one branch could silently select private-instance behavior.

### Rejected: global text replacement

This would corrupt import paths, legal notices, compatibility keys and historical documentation. Paperclip exact-title and failover-prefix changes require explicit migration logic.

## Production Identity

- Name: `FNDR`
- Meaning: `Founder`
- Browser title: `FNDR`
- Description: `FNDR — Founder operating system and AI agent command center`
- Cockpit: `FNDR Cockpit`
- Client Legacy style: `FNDR Monolith`
- Package: `fndr`
- Assets:
  - `/brand/fndr-lockup.svg` and `fndr-lockup-reverse.svg`
  - `/brand/fndr-wordmark.svg` and `fndr-wordmark-reverse.svg`
  - `/brand/fndr-mark.svg` and `fndr-mark-reverse.svg`
  - `app/icon.svg`

The monogram derives from the F in the wordmark and adds a restrained diagonal terminal inspired by the N. The curved R leg remains the main wordmark signature. The FOUNDER descriptor is omitted from compact contexts.

## Paperclip Migration

- New issues use `FNDR Cockpit` and the FNDR panel description.
- Lookup accepts both current and legacy titles, preferring an already-current issue and never creating a second open cockpit.
- Repair of an existing legacy issue includes title/description migration only when the connector already performs a safe repair write; closed issues remain untouched.
- Failover dedupe accepts both `[FNDR failover]` and `[Founder OS failover]`, with the new prefix used for new alerts.
- Tests cover current-only, legacy-only, both-present, closed-legacy, no-cockpit and mixed old/new alert histories.

## Accessibility and Visual Acceptance

- Home links have an explicit accessible name; decorative images inside labelled links use empty alt text.
- Large standalone lockups use `FNDR — Founder` as alternative text.
- FNDR-specific CSS filter rules preserve black-on-light and white-on-dark rendering without changing GladOS asset treatment.
- Verify monogram/wordmark/lockup at compact and large sizes, both themes, all three UI trees, expanded/rail sidebar and login.
- Verify favicon and confirm no clipping, white rectangles or descriptor text in compact UI.

## Remaining Builder Decisions

- Exact SVG path geometry may be adjusted optically during browser inspection while retaining the supplied typography direction.
- Existing failing tests unrelated to this rebrand will be recorded separately rather than hidden or broadly rewritten.
- If authenticated browser access is unavailable, static asset and unauthenticated login visuals will be verified and remaining authenticated surfaces explicitly marked unverified.
