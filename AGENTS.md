# FNDR: agent rules

Full project notes live in **CLAUDE.md** (same directory) — read it first.
This file exists so non-Claude agents (Codex, etc.) get the same house rules.

## Brand compatibility
- Visible product identity: **FNDR**, meaning Founder.
- Canonical internal brand ID: `thefounder`. Keep existing storage, cookies,
  environment variables, CSS token families, directories and integration IDs.
- Asset, accessibility, Paperclip and failover aliases are documented in
  `docs/brand/FNDR.md`; central runtime selection lives in `lib/brand.ts`.

## Non-negotiables
- **Never commit or copy secrets.** Credentials live in `.env.local`
  (gitignored); `lib/creds.ts` resolves them.
- **Never push to a remote without the operator's explicit yes.** Commit
  locally, small checkpoints, often.
- **Honest or absent.** Nothing in the UI may claim a state the system is not
  actually in.
- **Tests before claims.** `npm test` and `npm run typecheck` must pass.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
