# Auto-mode install plan

Date: 2026-12-10

## Scope and precedence

This setup changes agent harness policy only. It does not migrate application
AI/styling code, install dependencies, configure external services, or replace
the repository's existing rules.

Precedence remains: direct operator instruction → FounderOS `CLAUDE.md` and
`AGENTS.md` → project settings → user-level ECC guidance. No global settings or
credentials are modified by this plan.

## Installation map

| Surface | Action | State |
| --- | --- | --- |
| DAILY inventory | Create `docs/auto-mode/daily.md` with concrete repository evidence | Applied |
| LIBRARY inventory | Create `docs/auto-mode/library.md`; retain all surfaces | Applied |
| ECC agents/skills/commands/rules | Keep existing user-level discovery; use inventories for project routing | No file copying required |
| Project permissions | Create `.claude/settings.json` with the reviewed policy below | Blocked by auto-mode classifier at last attempt |
| Hooks | Reuse the existing global ECC hooks; add no project duplicate | No change |
| Optional `skill-library` router | Do not create; no second routing/install system is needed | Skipped deliberately |
| `type-ai` and `ponytail` | Do not install; retain current AI SDK/Zod and Tailwind/CSS variables | Rejected on evidence |
| Dependencies and application code | Preserve exactly as found | No change |
| Git commits/pushes | Not part of setup; always require the applicable operator approval | No action |

DAILY/LIBRARY is a routing policy, not a claim that 666 surfaces were copied into
the repo. Avoiding duplicate project copies prevents upstream drift and preserves
the user's existing ECC installation.

## Intended `.claude/settings.json`

```json
{
  "$schema": "https://json.schemastore.org/claude-code-settings.json",
  "permissions": {
    "allow": [
      "Bash(npm test *)",
      "Bash(npm run test *)",
      "Bash(npm run typecheck *)",
      "Bash(npm run build *)",
      "Bash(npm view *)",
      "PowerShell(npm test *)",
      "PowerShell(npm run test *)",
      "PowerShell(npm run typecheck *)",
      "PowerShell(npm run build *)",
      "PowerShell(npm view *)",
      "WebFetch(domain:ai-sdk.dev)",
      "WebFetch(domain:code.claude.com)",
      "WebFetch(domain:nextjs.org)",
      "WebFetch(domain:react.dev)",
      "WebFetch(domain:registry.npmjs.org)",
      "WebFetch(domain:tailwindcss.com)",
      "WebFetch(domain:unpkg.com)",
      "WebFetch(domain:vercel.com)",
      "WebFetch(domain:vitest.dev)",
      "WebFetch(domain:zod.dev)"
    ],
    "ask": [
      "Bash(npm install *)",
      "Bash(npm ci *)",
      "Bash(npm update *)",
      "Bash(npx *)",
      "Bash(npm run dev *)",
      "Bash(npm run start *)",
      "Bash(npm run preview *)",
      "Bash(git commit *)",
      "Bash(git push *)",
      "PowerShell(npm install *)",
      "PowerShell(npm ci *)",
      "PowerShell(npm update *)",
      "PowerShell(npx *)",
      "PowerShell(npm run dev *)",
      "PowerShell(npm run start *)",
      "PowerShell(npm run preview *)",
      "PowerShell(git commit *)",
      "PowerShell(git push *)"
    ],
    "deny": [
      "Read(./.env)",
      "Read(./.env.local)",
      "Read(./.env.*.local)",
      "Read(./.env.development)",
      "Read(./.env.production)",
      "Read(./.env.test)",
      "Read(./data/**)",
      "Read(./public/content-media/**)"
    ]
  }
}
```

### Why these rules are narrow

- Allow only existing verification/build commands and npm metadata lookup.
- Include both supported shells because this Windows environment exposes Bash
  and PowerShell.
- Require approval for package acquisition, `npx`, persistent servers, commits,
  and pushes. `npm run test:watch` is intentionally not broadly allowed.
- Deny direct reads of real secret/workspace/media files. `.env.example` remains
  available for safe setup documentation.
- Do not set `permissions.defaultMode`; official documentation says `auto` and
  `bypassPermissions` cannot be forced from project/local settings.
- Do not add broad `Bash(*)`, arbitrary `node -e`, deployment, or remote-service
  approvals.

## Activation and verification order

1. Create the settings file only through an approved normal configuration path;
   do not bypass a classifier denial with an unrelated execution channel.
2. Parse it as strict JSON and confirm that no `defaultMode` or credential value
   exists.
3. Start or select a session whose primary working directory is `C:\FounderOS`.
   Creation alone does not prove it is active in a session rooted at `C:\`.
4. Verify the 58 DAILY and 608 LIBRARY inventory counts against the source roots.
5. Confirm no off-language rules, duplicate hooks, formatter/linter shims, or
   new dependencies were installed.
6. Run `npm run typecheck` and `npm test`; record failures without attributing
   them to setup unless the setup caused them.
7. Record actual results in [verification.md](verification.md).

## Rollback

The intended rollback is limited to deleting the new `docs/auto-mode/` notes and
the new project `.claude/settings.json`, if created. No existing user file should
be restored, overwritten, or deleted as part of rollback. No rollback is
currently authorized or needed.
