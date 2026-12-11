> **Superseded: this historical audit is retained for provenance only. Current authority: docs/brand/FNDR.md.**

# TheFounder — brand brief (rebrand from "FounderOS")

## Identity
- Name: **TheFounder** (product id `thefounder`, default brand for this fork)
- Upstream name: FounderOS (on the GladOS codebase) — MIT licensed, upstream `Bennettxai/FounderOS`
- This fork: `GangNiaga/TheFounder` (remote already updated; embedded PAT removed)
- Tagline / one-line promise: a personal operating system — your agents, social, content lab and radar, self-hosted and private
- Voice: plain, operator-first, no hype; no unverifiable marketing claims (house rule: "Honest or absent")

## Visuals
- Mark: `public/brand/thefounder-mark.svg` (open bracket + T foundry mark, works on light/dark)
- Primary colour: `#006bff` (measured from `app/globals.css`; brand accents)
- Colours/typography/spacings are CSS custom-property tokens in `app/globals.css` (`--gl-*` / `--g-*` / `--viz-*`) — no raw hex in components
- Fonts: CSS token stacks in `app/globals.css` (system-ui / Inter family per the design system)

## Where the name shows (user-visible, changed)
- `lib/brand.ts` — `BRANDS.thefounder` = { name: 'TheFounder', title: 'THEFOUNDER' }, default when `GLADOS_BRAND` is unset
- `public/brand/thefounder-mark.svg` — mark used by `BRAND.mark`
- `lib/demo/company.json` / `lib/demo/company.ts` — demo social handles `@thefounder`, campaign `camp-thefounder`
- UI strings (nav, headings, buttons, empty states, emails, PDF/report titles, app metadata, OpenGraph) — see `replica/surface-map.md` bucket A priority files

## What stays (internal identifiers — NOT renamed)
Per the rebrand rule "user-visible identity changes; internal identifiers stay as-is", these carry no user-visible meaning and renaming them is pure churn:
- `GLADOS_BRAND` env var (selects the brand; `next.config.mjs` inlines it at build)
- `glados_session` cookie name, `glados.db` database filename
- `--gl-*` / `--g-*` / `--g-r-*` CSS custom-property prefixes and tokens
- `BRAND.id = 'founderos'` / `BRAND.name = 'FounderOS'` TypeScript constants
- `founderos/` folder (internal package structure)
- test predictor name `brody` / `glanville` (internal lab data, not branding)
- CSS class names `g-*`, `bh-*`, `wfc-*`, `lib-*`, `con-*`, `slab-*`, `card-*`, `topbar-*`
- Env vars: `GLADOS_DB`, `GLADOS_ENV_LOCAL`, `GLADOS_MODE_FILE`, `GLADOS_DATA_DIR`, `GLADOS_AUTOMATION_DIR`, `GLADOS_TRUSTED_HOSTS`, `GLADOS_PASSWORD_HASH`, `GLADOS_SESSION_SECRET`, `GLADOS_TZ`, `DEMO_MODE`

## Legally required to keep (MIT attribution)
- `LICENSE`: keep `Copyright (c) 2026 FounderOS` AND add `Copyright (c) 2026 TheFounder` (MIT requires preserving the original notice)
- Upstream attribution `FounderOS-DEMO by Bennettxai` (allowed via `ALLOW_LINE` in the personal-data guard)

## What must NOT be inherited from the original
- Tracking: `api.thumbmarkjs.com`, `go.founderos.sh/api/tracking/*` (verified absent from repo code)
- Marketing claims not in repo: "compute 57ms", "$5,800 Done for You", "Trustpilot 5★", "ComputeSDK #1/28" (verified absent)
- `bennettx.ai` email and `Bennettxai` clone URL — removed from README.md
- `@exosoft.io` mail domain — removed from `lib/lab/radar/config.ts`
- Personal names / tailnet — kept out by `tests/no-personal-data.test.ts` denylist

## Sweep config (`replica/brand.json`)
`avoid`: FounderOS / FOUNDEROS / founderos / GladOS / GLADOS / glados / Bennett / BENNETT / Bennettxai
`domains`: founderos.sh / app.founderos.sh / thefounderos.com / founderos.com
`colors`: #006bff
Run clean-gate: `python3 <sweep.py> . --config replica/brand.json`
Expect hits only in bucket B (internal identifiers, listed above) and bucket C (LICENSE + attribution); bucket A/D/E/F must be zero after rebrand.
