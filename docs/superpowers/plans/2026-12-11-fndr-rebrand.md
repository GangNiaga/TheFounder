# FNDR Rebrand Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Ship FNDR as the complete visible product identity with production SVG assets and backward-compatible runtime integrations.

**Architecture:** Keep `thefounder` as the internal canonical client ID while replacing its visible registry fields and assets. Add optional brand lockup/wordmark fields for responsive rendering, scoped FNDR theme rules, and explicit legacy aliases at Paperclip lookup/deduplication boundaries.

**Tech Stack:** Next.js 14 App Router, React 18, TypeScript strict, CSS variables, static SVG, Vitest, better-sqlite3-backed existing integrations.

**Spec:** `docs/superpowers/specs/2026-12-11-fndr-rebrand-design.md`

## Global Constraints

- No `.env`, credential or private `data/` reads; no dependency installation.
- Preserve unrelated working-tree changes and all legal/upstream notices.
- Do not rename internal IDs, directories, cookies, database files, env vars or CSS token families.
- No commits or pushes.
- No emojis in UI and no raw component hex colors.
- Run targeted tests after every task, then `npm run typecheck` and `npm test` before completion claims.

## Review Focus

- Both current and legacy cockpit issues exist: reuse the current FNDR issue and never create a third issue; pin in Task 3.
- Only a closed legacy cockpit exists: create one new FNDR cockpit without reopening history; pin in Task 3.
- Old and new failover alerts are interleaved: neither marker is posted twice; pin in Task 3.
- FNDR artwork is rendered below 32px or on white/dark surfaces: use monogram and correct theme treatment; pin in Tasks 1/2/7.
- Explicit legacy `GLADOS_BRAND=glados` remains private GladOS while unset/`fndr`/legacy client aliases resolve to FNDR; pin in Task 1.

---

### Task 1: Brand Registry and Production SVG System

**Files:**
- Create: `tests/fndr-brand.test.ts`
- Create: `public/brand/fndr-{lockup,wordmark,mark}{,-reverse}.svg`
- Modify: `lib/brand.ts`
- Modify: `app/icon.svg`

**Interfaces:**
- Produces: `Brand` with existing `id/name/title/mark`, optional `wordmark`, `lockup`, and `description` fields.
- Produces: `brandFor(undefined|'fndr'|'founderos'|'thefounder')` returning FNDR with canonical internal `id='thefounder'`; `brandFor('glados')` unchanged.

- [x] Write failing tests for FNDR aliases, private GladOS preservation, required assets, tight viewBoxes, absence of `<text>`, and transparent logo artwork.
- [x] Run `npm test -- tests/fndr-brand.test.ts`; expect failures for missing FNDR assets and old registry values.
- [x] Implement the black/reversed path-based SVGs and black-rounded-square favicon with white monogram; retain the supplied heavy FNDR lettering, curved R gesture and optional thin FOUNDER descriptor.
- [x] Update the central registry and metadata description without introducing a new behavior-bearing ID.
- [x] Run `npm test -- tests/fndr-brand.test.ts tests/os-mark.test.ts`; expect the new contract to pass and update only outdated old-brand expectations in `os-mark` if required.

### Task 2: Responsive Brand Rendering, Metadata and Themes

**Files:**
- Modify: `app/layout.tsx`
- Create: `app/manifest.ts`
- Modify: `components/Sidebar.tsx`
- Modify: `components/legacy/Marks.tsx`
- Modify: `components/login/LoginG.tsx`
- Modify: `components/login/LoginL.tsx`
- Modify: `components/LoginForm.tsx`
- Modify: `app/login/page.tsx`
- Modify: `app/globals.css`
- Test: `tests/os-mark.test.ts`, `tests/fndr-brand.test.ts`

**Interfaces:**
- Consumes: optional `BRAND.wordmark`, `BRAND.lockup`, `BRAND.description` from Task 1.
- Produces: expanded sidebar wordmark, rail monogram, large login lockups, FNDR manifest/metadata and `data-brand='fndr'` theme scoping.

- [x] Add failing source/render assertions for wordmark/monogram selection, accessible home names, large-lockup alt text and metadata/manifest identity.
- [x] Run the targeted tests and confirm they fail on the old rendering/metadata.
- [x] Implement responsive rendering with legacy fallbacks for brands without optional assets; do not alter form behavior or authentication logic.
- [x] Add scoped FNDR monochrome filter rules for dark/light, Classic/GladOS/Legacy and the Daylight login exception; leave GladOS artwork rules unchanged.
- [x] Run `npm test -- tests/fndr-brand.test.ts tests/os-mark.test.ts tests/g-brand.test.ts tests/smoke-legacy.test.ts` and fix brand-contract drift only.

### Task 3: Paperclip Cockpit and Failover Compatibility

**Files:**
- Create: `tests/fndr-paperclip.test.ts`
- Modify: `founderos/lib/cockpit-issue.ts`
- Modify: `founderos/lib/connectors/paperclip.ts`
- Modify: `founderos/lib/agent-failover.ts`

**Interfaces:**
- Produces: `COCKPIT_TITLE='FNDR Cockpit'`, a legacy-title set/predicate, and repair metadata capable of migrating an existing open legacy issue.
- Produces: `FAILOVER_NOTE_PREFIX='[FNDR failover]'` plus legacy-prefix-aware `isAlertPosted`.

- [x] Write failing tests for current-only, legacy-only, both-present, closed-legacy, no-cockpit and old/new failover histories.
- [x] Run `npm test -- tests/fndr-paperclip.test.ts`; confirm the old exact-title/prefix behavior fails the new cases.
- [x] Implement aliases and deterministic current-issue preference; migrate legacy title/description only through a safe open-issue repair patch, never reopen closed issues or create duplicates.
- [x] Run `npm test -- tests/fndr-paperclip.test.ts` and related Paperclip/failover suites discovered during implementation.

### Task 4: Visible Copy and Appearance Identity

**Files:**
- Modify: `lib/appearance.ts`
- Modify: `components/AppearancePicker.tsx`
- Modify: `app/social/page.tsx`
- Modify: `lib/demo/company.json`
- Modify: `lib/demo/company.ts`
- Test: `tests/legacy-style.test.ts`, `tests/smoke-legacy.test.ts`, `tests/g-brand.test.ts`, `tests/trading-page.test.ts`, `tests/creative-engine-sample.test.ts`

**Interfaces:**
- Produces: client label `FNDR Monolith`; private GladOS retains its existing Legacy label.
- Produces: FNDR-only demo/sample wording; no changes to real historical content or demo IDs.

- [x] Update brand expectations to failing FNDR assertions before implementation, including FNDR trading fixture and sample-world exclusion coverage.
- [x] Run the focused tests to confirm outdated expectations fail.
- [x] Implement label/tooltip and demo copy changes while retaining internal `legacy`, `camp-thefounder` and related IDs.
- [x] Run the focused tests and ensure private GladOS expectations still pass.

### Task 5: Package, Documentation, Brand Guide and Legal Metadata

**Files:**
- Modify: `package.json`, `package-lock.json`
- Modify: `README.md`, `CLAUDE.md`, `AGENTS.md`
- Modify: `replica/brand.md`, `replica/surface-map.md`
- Modify: `LICENSE`
- Modify: `tests/no-personal-data.test.ts`
- Create: `docs/brand/FNDR.md`

**Interfaces:**
- Produces: package name `fndr`, FNDR agent/project guidance, current brand authority and explicit historical/superseded provenance.

- [x] Add failing assertions for FNDR product-name privacy handling and required documentation/asset guidance where appropriate.
- [x] Update package metadata and product prose without inventing repository URLs or renaming local paths.
- [x] Mark historical TheFounder documents superseded, preserve denylisted/private details, and add rather than replace copyright notices.
- [x] Document lockup/wordmark/monogram usage, alt text, theme behavior, internal compatibility keys, Paperclip aliases and the separate abstract Conductor symbol.
- [x] Run `npm test -- tests/no-personal-data.test.ts tests/lab-founderos.test.ts tests/adpilot-globe.test.ts` and preserve unrelated baseline failures faithfully.

### Task 6: Full Static and Regression Verification

**Files:**
- Modify only files with demonstrated FNDR-related failures.

- [x] Run `npm run typecheck`; fix all rebrand-introduced TypeScript errors.
- [x] Run all focused brand, appearance, login, metadata, Paperclip, demo and smoke suites.
- [x] Run `npm test`; record exact pass/fail counts and separate pre-existing failures from rebrand regressions.
- [x] Run a source scan for remaining user-facing `Founder OS`, `TheFounder`, `FounderOS`, `Bennett Legacy` and favicon `OS`; retain only compatibility, provenance, internal or historical occurrences with justification.

### Task 7: Real Visual Verification and Final Review

**Files:**
- Create verification evidence only under the project's existing test/output conventions if needed; no production placeholders.

- [x] Inspect every SVG at compact and large sizes in a browser; confirm tight cropping, transparent backgrounds and legible monogram/wordmark/descriptor.
- [ ] Launch the app without reading credentials and verify login plus accessible authenticated/demo surfaces across Classic, FNDR Monolith and GladOS styles, light/dark, expanded/rail sidebar and favicon.
- [x] Check 16/24/32/48/128px rendering and mobile widths; record any surface that cannot be authenticated as unverified rather than claiming visual success.
- [x] Dispatch code and design reviewers; address all rebrand-introduced CRITICAL/HIGH findings.
- [x] Update this plan's checkboxes and report exact changed surfaces, verification evidence and remaining baseline issues. No commit or push.
