# FNDR: project notes for coding agents

Read this first. Same rules apply to any agent (see AGENTS.md).

## What this is
A Next.js 16 (App Router) + SQLite personal operating system. One database
(`lib/db.ts`, opened via `lib/data.ts`), typed with zod schemas in
`lib/schemas.ts`. Pages under `app/`, shared UI under `components/`, domain
logic and connectors under `lib/`. Tests are vitest (`tests/`), including
`smoke.test.ts` (every page renders) and `smoke-api.test.ts` (every GET route
answers 200).

- `founderos/`: the Agents board and Social pages (`app/agents`, `app/social`)
  and the UI they need. They read the database and connectors; nothing in
  `founderos/` has its own data layer.
- `lib/demo/`: the demo company. A fresh clone runs in demo mode and
  `lib/demo/store.ts` builds `demo-data/` from it on first start. Demo rows
  never go into `data/`.

The product ships under `lib/brand.ts`; the canonical internal brand ID remains
`thefounder` (selectable through the internal `GLADOS_BRAND` env var). The
user-visible identity is FNDR, meaning Founder. Unset, `fndr`, `founderos`,
`thefounder` and unknown selectors resolve to FNDR; explicit `glados` preserves
the private legacy GladOS identity. Internal identifiers (`GLADOS_BRAND`,
`glados_session`, `glados.db`, `--gl-*` CSS tokens) are intentionally left as-is
because renaming them would break compatibility without improving the product.
See `docs/brand/FNDR.md` for asset, accessibility and integration rules.

## House rules
- **Honest or absent.** No placeholder metrics, fake "connected" states, or
  demo text dressed as real data. An unconfigured integration shows a
  *Not configured* badge and a *Set up* link (`SetupLink` / `setupHrefFor`;
  `tests/setup-links.test.ts` enforces it).
- **Never commit secrets.** Only `.env.example` is tracked. Keys are read
  through `lib/creds.ts`.
- **No emojis in UI.** Inline stroke icons only.
- **Every colour is a token** in `app/globals.css`; no raw hex in components.
- Keep the seed structural (`lib/seed.ts` seeds departments only): real data
  (`data/`) starts blank. Demo content belongs in `lib/demo/` and only ever
  reaches `demo-data/`.
- Run `npm test` and `npm run typecheck` before claiming a change works.
- `lint:ci`'s `--max-warnings` is a ratchet pinned to the current warning
  count: lower it when you remove warnings, never raise it.

## Env
`GLADOS_DEFAULT_MODE` (`demo` unless set to `real`: what a fresh clone opens
on), `GLADOS_DB` (db path), `GLADOS_HOST` (bind address; loopback until a password
exists), `GLADOS_PASSWORD_HASH` + `GLADOS_SESSION_SECRET` (written by Setup →
Security, never hand-set),
`BRAIN_PROVIDER` / `GBRAIN_BIN` / `GBRAIN_STORE` (brain), plus connector keys
listed in `.env.example`.
