# Durable agent messages on Vercel

Date: 2026-12-14
Status: implementation plan

## Objective

Keep live agent conversations available across Vercel serverless instances while preserving the existing SQLite behavior for local, demo, and real installations.

## Root cause

FNDR persists `agent_messages` in `better-sqlite3`. On Vercel there is no configured `GLADOS_DB` or durable storage connector, so `lib/paths.ts` falls back to the OS temp directory. A chat can therefore be written and read on one warm instance, then disappear when a later request lands on another instance or after a cold start.

## Decision

Add one narrow async message-store facade:

- Local and existing installs: the current SQLite repository.
- Production with `BLOB_READ_WRITE_TOKEN`: private Vercel Blob, one JSON blob per message under an agent-scoped prefix.
- Blob listing is append-only, so concurrent turns cannot overwrite a shared conversation document.
- Reads validate every payload with `AgentMessageSchema`; storage errors are surfaced instead of silently falling back to ephemeral data.

## Files

### New

- `lib/agent-message-store.ts` — SQLite and private Vercel Blob implementations behind `AgentMessageStore`.
- `tests/agent-message-store.test.ts` — deterministic blob-store behavior and production selection tests.

### Changed

- `lib/agents/chat.ts` — persist and replay through the message-store facade.
- `lib/chats-view.ts` — build the rail and thread from the message-store facade.
- `app/api/chats/[agentId]/route.ts` — await the now-async thread builder.
- `app/chats/page.tsx` — no behavioral change; already awaits `buildChatsView`.
- `tests/chats-page.test.ts` and `tests/impl-chats-roster.test.ts` — await changed builders.
- `package.json` / `package-lock.json` — official `@vercel/blob` client.

## Test-first steps

1. Add a failing test proving a Blob-backed message survives a new store instance and remains ordered.
2. Add a failing test proving the chat rail/thread reads a durable message for an agent absent from the SQLite roster.
3. Run the focused tests and confirm failure for the missing durable behavior.
4. Implement the smallest store facade and wire the two live-chat paths.
5. Run focused tests, typecheck, lint, full suite, and production build.

## Deployment and verification

1. Create a private Vercel Blob store connected to project `thefounder`.
2. Set production `GLADOS_DEFAULT_MODE=real` so the production UI does not disable live sending as a Filming preview.
3. Commit and push the authorized change to `origin/main`.
4. Wait for GitHub Actions and the new Vercel deployment.
5. Prove: POST live NIM chat → GET thread from a separate request → page deep link → desktop/mobile browser QA with no 4xx/5xx.
6. Record the sanitized outcome in the Obsidian daily handoff.

## Safety and rollback

- No credential is committed or logged.
- Blob writes are idempotent by deterministic message id.
- Roll back the deployment if production verification fails; the previous deployment remains available.
- Local SQLite behavior remains the default and is covered by the existing suite.
