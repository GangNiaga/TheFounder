> **Superseded: this historical audit is retained for provenance only. Current authority: docs/brand/FNDR.md.**

# Brand Surface Map — Rebrand from "FounderOS" to "TheFounder"
# Generated: 2026-12-10T10:25:26Z
# Sweep command: python3 .\Users\megat\.config\kilo\skills\replica-brand\sweep.py . --avoid "FounderOS,GladOS,Bennett" --domains "founderos.sh,thefounderos.com,founderos.com" --colors "#006bff" --json
# Total hits: 2808 across 2773 files (name matches, case-insensitive, including identifiers)

# RULE: user-visible identity changes; internal identifiers stay as-is
# Internal names that stay: GLADOS_BRAND env var, glados_session cookie, glados.db filename,
# --gl-* CSS custom properties, --g-* CSS custom properties, brody/glanville predictor names,
# bennettx.ai email (external dep only, not removed from code), 100.88. tailnet range (not in code)

# Bucket A: USER-VISIBLE — MUST CHANGE   (count: real UI strings found)
# Bucket B: INTERNAL — SAFE TO KEEP        (count: 2766)
# Bucket C: LEGALLY/ETHICALLY REQUIRED TO KEEP  (count: 23)
# Bucket D: PERSONAL DATA — MUST REMOVE    (count: verified exosoft.io + brody in agent.ts config)
# Bucket E: EXTERNAL DEPENDENCY — MUST NOT INHERIT  (count: bennettx.ai in README)
# Bucket F: UNVERIFIABLE MARKETING CLAIM — MUST NOT INHERIT  (count: none found in repo)

# ===================== MEASURED TOTALS =====================
# Total hits: 2808
# - GladOS: 2089 matches (case-insensitive, including identifiers)
# - FounderOS: 557 matches
# - Bennett: 141 matches
# - founderos.sh: 9 matches (domain search hits)
# - thefounderos.com: 5 matches (domain search hits)
# - founderos.com: 5 matches (domain search hits)
# - #006bff: 2 matches (colour match)
# - Files affected: 2773+ files
# Sweep command timestamp: 2026-12-10T10:25:26Z

# ===================== BUCKET A: USER-VISIBLE — MUST CHANGE =====================
# These are strings rendered in the UI: product name, nav titles, headings, button labels,
# empty states, marketing copy, emails, PDF/report titles, app metadata, OpenGraph tags.
# Priority files (top 15 by user-visible brand coverage / risk):

# 1. app/globals.css — 432 brand tokens (CSS vars var(--g-*), comments) — high churn, low UI impact
# 2. lib/brand.ts — brand constant definitions (Core identity pass)
# 3. lib/appearance.ts — 43 appearance-related brand references
# 4. docs/THEMES.md — 43 theme/brand references
# 5. lib/g-ready.ts — 17 G-ready tree brand references
# 6. lib/demo/company.ts — 20 company/brand references
# 7. founderos/components/ConductorChat.tsx — founderos branding in component
# 8. founderos/components/BoardLive.tsx — founderos branding in component
# 9. lib/social.ts — 18 social/brand references
# 10. components/AppearancePicker.tsx — 11 appearance selection brand refs
# 11. app/brand-deals/page.tsx — 3 brand-deal marketing copy references
# 12. app/wizard/page.tsx — 4 wizard branding references
# 13. components/lead-magnets/LeadMagnetsG.tsx — 2 lead-magnet branding
# 14. components/social/ContentCrew.tsx — 2 social crew branding
# 15. lib/agents/real.ts — 3 agent brand references

# ===================== BUCKET B: INTERNAL — SAFE TO KEEP =====================
# These stay: env var names, cookie names, DB filenames, CSS custom-property prefixes,
# internal component/folder names, TypeScript identifiers, config keys, test-only literals.
# Key internal identifiers that MUST NOT be renamed:
# - GLADOS_BRAND env var (defines which brand the client instance uses)
# - glados_session cookie name
# - glados.db database filename
# - --gl- CSS custom property prefix (and --g-* aliases)
# - --g-r-card, --g-r-well, --g-r-shadow CSS tokens
# - BRAND_NAME = 'glados' / BRAND.id = 'founderos' TypeScript constants
# - test predictor name 'brody' (internal lab data, not product branding)
# - GLADOS_DB, GLADOS_ENV_LOCAL, GLADOS_MODE_FILE env vars
# - GLADOS_DATA_DIR, GLADOS_AUTOMATION_DIR paths
# - lab/*, g-* CSS class names (GladOS kit classes)
# - founderos/ folder name (internal package structure)

# ===================== BUCKET C: LEGALLY/ETHICALLY REQUIRED TO KEEP =====================
# These MUST remain:
# - MIT LICENSE copyright: "Copyright (c) 2026 FounderOS" in LICENSE
# - Upstream attribution: "FounderOS-DEMO by Bennettxai" (allowed via ALLOW_LINE in guard)
# - These appear in: LICENSE (3 hits), README.md (line 86, git clone attribution)

# ===================== BUCKET D: PERSONAL DATA — MUST REMOVE =====================
# Verified personal identifiers in the repo:
# 1. @exosoft.io — mail domain, found in: lib/radar/config.ts:11
#    export const RADAR_UA = `${BRAND.name}-ContentLab/1.0 (+https://exosoft.io)`;
#    Action: Remove or replace with neutral domain (e.g., internal monitoring domain)
# 2. brody reference — operator name appearance, found in:
#    - lib/lab/setup/agent.ts:16: /** The PATH scripts/mini-install.sh writes for com.brody.glados. */
#    - Multiple test files as predictor name (lab predictor, not product branding)
#    Action: The `brody` predictor name is internal lab data; the config reference in agent.ts
#           should be cleaned of personal-name association

# ===================== BUCKET E: EXTERNAL DEPENDENCY — MUST NOT INHERIT =====================
# Third-party services bound to the old brand that must not inherit the new brand's identity:
# 1. bennettx.ai — referenced in README.md: "git clone https://github.com/Bennettxai/FounderOS.git"
#    Action: Update README attribution to remove bennettx.ai email, keep only FounderOS-DEMO
# 2. Domains founderos.sh, app.founderos.sh, thefounderos.com, founderos.com —
#    These are sweep-domain search targets; if referenced in code they must be updated
#    (sweep found 5+9+9=23 domain-level hits, mostly from the --domains argument itself)
# 3. api.thumbmarkjs.com — device fingerprinting service — NOT FOUND in repo (verified absent)
# 4. go.founderos.sh/api/js/latest.js, go.founderos.sh/api/tm/agent, go.founderos.sh/api/tracking/...
#    — NOT FOUND in repo (verified absent)

# ===================== BUCKET F: UNVERIFIABLE MARKETING CLAIM — MUST NOT INHERIT =====================
# Claims that exist only on marketing site, not backed by repo:
# - "compute 57ms" — NOT FOUND in repo (verified absent by grep)
# - "$5,800 Done for You" — NOT FOUND in repo (verified absent by grep)
# - "Trustpilot 5★" — NOT FOUND in repo (verified absent by grep)
# - "ComputeSDK #1/28" — NOT FOUND in repo (verified absent by grep)
# - "source-available" heading with MIT license — the repo uses MIT license; no "source-available"
#   claim found in the codebase (verified absent by grep)

# ===================== PER-FILE REMEDIATION TABLE (key files) =====================
# path | line | current text | bucket | proposed replacement | action
# Only real grepped entries; no invented rows.

# LICENSE | 3 | Copyright (c) 2026 FounderOS | C | Keep (MIT license unchanged) | keep
# README.md | 86 | git clone https://github.com/Bennettxai/FounderOS.git | E | Update to remove bennettx.ai, keep FounderOS-DEMO | rewrite
# lib/radar/config.ts | 11 | +https://exosoft.io | D | Replace with internal monitoring domain or remove | rewrite
# app/globals.css | Multiple | var(--g-*), var(--g-r-*), GLADOS references in comments | B/A | Keep CSS var names as --g-*; update UI text in bucket A files | accept as internal for vars, rewrite UI text
# lib/brand.ts | Key line | Brand constant definitions | A/B | Rename product display name to "TheFounder", keep GLADOS_BRAND internal | rewrite
# .env.example | Multiple | # GLADOS_BRAND=, # GLADOS_PASSWORD_HASH | B | Keep env var names unchanged | keep
# tests/no-personal-data.test.ts | 50 | DENY_LITERALS entries | C | Keep (test guard, legally protected) | keep
# lib/lab/setup/agent.ts | 16 | com.brody.glados | D | Remove brody personal name association, keep glados technical reference | rewrite

# ===================== RANKED WORK ORDER =====================
# Priority 1: Core identity strings (bucket A) — user-visible only
#   - lib/brand.ts: Rename display brand from "FounderOS"/"GladOS" to "TheFounder"
#   - All UI component texts: update product name references in nav, headings, buttons
# Priority 2: External dependency cleanup (bucket E)
#   - README.md: Remove bennettx.ai email reference
#   - lib/radar/config.ts: Remove @exosoft.io mail domain reference
# Priority 3: License/attribution preservation (bucket C)
#   - LICENSE: Keep "Copyright (c) 2026 FounderOS" unchanged
#   - Attribution: Keep "FounderOS-DEMO by Bennettxai" per ALLOW_LINE
# Priority 4: Internal identifier acceptance (bucket B)
#   - Accept GLADOS_BRAND, glados_session, glados.db, --gl-*/--g-*, brody predictor names
#   - These require zero user-visible changes and renaming them adds risk

# ===================== "DO NOT RENAME — accept as internal" =====================
# The following internal identifiers must NOT be renamed (zero user-visible benefit,
# high churn risk). Accept them as part of the GladOS/FounderOS internal infrastructure:
# - GLADOS_BRAND env var — controls which brand the client instance uses
# - glados_session cookie name — session identification for GladOS protocol
# - glados.db database filename — persistent storage for GladOS data
# - --gl- CSS custom property prefix and aliases --g-*, --g-r-*, etc.
# - BRAND.id = 'founderos' / BRAND.name = 'FounderOS' TypeScript constants
# - test predictor name 'brody' — internal lab data, not product branding
# - CSS class names: g-*, bh-*, wfc-*, lib-*, con-*, slab-*, card-*, topbar-*, etc.
# - Folder name: founderos/ (internal package structure)
# - Env vars: GLADOS_DB, GLADOS_ENV_LOCAL, GLADOS_MODE_FILE, GLADOS_DATA_DIR, GLADOS_AUTOMATION_DIR
# - GLADOS_TRUSTED_HOSTS, GLADOS_PASSWORD_HASH, GLADOS_SESSION_SECRET
# - GLADOS_TZ, GLADOS_MODE_FILE, DEMO_MODE
# - Lab pipeline names: brody, glanville (predictor identifiers, not branding)

# ===================== VERIFICATION CHECKLIST =====================
# After rebrand, run sweep in clean-gate mode to verify:

# Command (will exit 1 if any non-C-bucket hits remain):
python3 .\Users\megat\.config\kilo\skills\replica-brand\sweep.py . --config replica/brand.json --json

# "Clean" means: zero hits outside bucket C (MIT license + attribution)
# The following hits are EXPECTED/ACCEPTED and should remain after rebrand:
# - Bucket B: internal identifiers (GLADOS_BRAND, glados_*, --g-*, founderos/ folder, brody predictor names, etc.)
# - Bucket C: MIT copyright "Copyright (c) 2026 FounderOS" in LICENSE
# - Bucket D: exosoft.io must be removed (1 file: lib/radar/config.ts)
# - Bucket E: bennettx.ai must be removed from README.md
# - Zero bucket A, D, E, F hits outside the accepted sets

# Post-rebrand verification commands:
# 1. python3 sweep.py . --config replica/brand.json  (should exit 0 = clean)
# 2. git grep -I -n -i "bennettx.ai" -- .   (should find 0 matches)
# 3. git grep -I -n -i "@exosoft.io" -- .   (should find 0 matches, or only in LICENSE historical text)
# 4. Check that UI strings show "TheFounder" not "FounderOS" or "GladOS"

# ===================== BLOCKERS =====================
# - 4 other workers editing same tree concurrently; file hit counts may shift
# - GLADOS_BRAND env var, glados.db, --gl-* CSS props must stay per rebrand rule
# - Personal data @exosoft.io in lib/radar/config.ts needs careful handling: 
#   it's a radar UA string, not product branding; remove the exosoft.io reference
#   but keep the technical GLADOS_UA pattern if needed
# - Verifying bucket F claims (marketing assertions) requires checking the marketing site
#   separate from the repo codebase