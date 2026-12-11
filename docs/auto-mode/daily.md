# DAILY inventory

Date: 2026-12-10  
Scope: FounderOS at `C:\FounderOS`; user-level ECC surfaces under `~/.claude`.

DAILY means the surface is a strong default for this repository. It does not mean
that a copy has been installed into the repository, nor that every surface must
be injected into every prompt. Existing user-level discovery remains intact.

## Stack evidence

| Layer | Observed evidence | Setup consequence |
| --- | --- | --- |
| Runtime | `README.md` requires Node.js 22 LTS; `.github/workflows/ci.yml` uses Node 22 and npm | Use npm scripts; do not introduce Bun, pnpm, or Yarn |
| Application | `package.json`: Next.js 14, React 18, TypeScript; `app/` and `components/` contain hundreds of TS/TSX paths | TypeScript, React, Next.js, and web guidance are relevant |
| Data | `lib/db.ts`, `lib/data.ts`, and `better-sqlite3` in `package.json` | SQLite guidance only; Prisma/PostgreSQL/Supabase are not defaults |
| Validation and AI | `zod` and `ai` 6.0.208; `lib/connectors/llm.ts` uses `generateText`, `tool`, `stepCountIs`, and AI Gateway | Use installed AI SDK/Zod documentation; no `type-ai` package |
| Styling | `tailwind.config.ts`, `postcss.config.mjs`, `app/globals.css`; color utilities map to CSS variables | Keep Tailwind and token-based themes; no Ponytail migration |
| Verification | `package.json`: Vitest and `tsc --noEmit`; CI runs typecheck then tests | Reuse existing gates; do not invent lint/format commands |
| Product constraints | `CLAUDE.md` and `AGENTS.md`: honest states, no secrets, no UI emojis, token colors, tests before claims | Project rules override generic global examples |

## Agents — 11 DAILY

Source: `~/.claude/agents/` (48 Markdown agent definitions observed).

| Agent | Repository evidence | Why it is a default |
| --- | --- | --- |
| `planner` | Multiple interacting surfaces under `app/`, `components/`, `lib/`, and `tests/` | Implementation planning for cross-module work |
| `architect` | Next.js routes, SQLite domain layer, external connectors, and agent runtime | System-boundary and dependency decisions |
| `code-architect` | Existing repository conventions in `CLAUDE.md` and established `lib/` modules | Feature designs must fit current patterns |
| `code-explorer` | Large route/component/domain surface | Trace actual execution before edits |
| `tdd-guide` | `npm test` uses Vitest; CI enforces tests | Test-first feature and regression work |
| `code-reviewer` | Project instructions require review after code changes | General correctness and maintainability gate |
| `typescript-reviewer` | TypeScript dependency and TS/TSX application surface | Type and async correctness review |
| `security-reviewer` | Auth/security UI, API routes, uploads, Stripe, credentials, and external connectors | Secrets, authorization, injection, SSRF, and input-boundary review |
| `build-error-resolver` | `npm run typecheck` and `npm run build` are existing scripts | Focused diagnosis when those gates fail |
| `e2e-runner` | Web application, page/API smoke tests, and `lab-e2e` script | Critical-flow verification when requested; it does not authorize installing Playwright |
| `doc-updater` | Existing `README.md`, `CLAUDE.md`, `AGENTS.md`, and `docs/` convention | Keep durable project knowledge synchronized |

## Skills — 20 DAILY

Source: `~/.claude/skills/` (450 `SKILL.md` files observed, excluding plugin
cache duplicates). These are routing defaults, not new dependencies.

| Skill | Repository evidence | Application boundary |
| --- | --- | --- |
| `using-superpowers` | Repository work uses multiple specialized workflow surfaces | Select the applicable workflow before acting |
| `brainstorming` | Product features span UI, domain, connectors, and agents | Use for non-trivial creative work; explicit autonomous instructions still win |
| `writing-plans` | Cross-module Next.js/SQLite changes | Plan exact files and verification before multi-file edits |
| `executing-plans` | Existing test and typecheck gates | Execute reviewed plans without unrelated rewrites |
| `test-driven-development` | Vitest tests and CI | Preserve existing test style; no new test framework by default |
| `systematic-debugging` | Many API routes, connectors, and asynchronous agent flows | Reproduce and diagnose before fixing |
| `verification-before-completion` | `CLAUDE.md` and `AGENTS.md` require tests before claims | Report actual command results only |
| `requesting-code-review` | Global and project review requirements | Review code changes and sensitive boundaries |
| `coding-standards` | TypeScript/React codebase with established house rules | Project conventions take precedence over generic examples |
| `error-handling` | API routes, database code, subprocesses, and network connectors | Typed/narrowed failures and honest user-facing states |
| `api-design` | `app/api/**/route.ts` is a core application surface | Resource behavior, validation, pagination, and errors |
| `backend-patterns` | `lib/db.ts`, `lib/data.ts`, domain modules, and connectors | Use SQLite/current abstractions, not examples' ORM choices |
| `react-patterns` | React 18 and a large shared component tree | Component/state design consistent with Next.js 14 |
| `react-testing` | Vitest and page smoke tests | Reuse installed tooling; do not assume Testing Library is installed |
| `frontend-patterns` | Next.js App Router plus `components/` and `founderos/` | Rendering, state, and data-loading guidance |
| `frontend-a11y` | Large interactive UI and web accessibility requirements | Semantic, keyboard, contrast, and reduced-motion checks |
| `e2e-testing` | Web routes, smoke suites, and `lab-e2e` script | Critical-flow guidance only; no automatic browser dependency install |
| `security-review` | Credentials, auth, payments, uploads, and third-party APIs | Security review before sensitive changes ship |
| `web-design-guidelines` | Token-driven product UI and explicit anti-placeholder rules | Preserve intentional product-specific design |
| `design-system` | `tailwind.config.ts` and theme variables in `app/globals.css` | Extend existing tokens instead of adding a styling runtime |

## Commands — 5 DAILY compatibility shims

Source: `~/.claude/commands/` (79 Markdown commands observed). Skills remain the
canonical workflow surface; these commands are retained only as convenient entry
points.

| Command | Maps to | Evidence |
| --- | --- | --- |
| `tdd` | Test-first workflow | Vitest script and CI |
| `verify` | Verification before completion | Required typecheck/test gates |
| `code-review` | Code review | Project review rules and sensitive application surface |
| `build-fix` | Build/type error resolution | Existing build and typecheck scripts |
| `e2e` | Critical-flow verification | Web app and existing `lab-e2e` workflow; no implied dependency installation |

## Rules — 22 DAILY

Source: `~/.claude/rules/` (89 Markdown files observed).

| Rule set | Count | Repository evidence | Notes |
| --- | ---: | --- | --- |
| `rules/common/*.md` | 10 | Applies to the npm/TypeScript delivery workflow | Agents, code review, coding style, development workflow, git workflow, hooks, patterns, performance, security, testing |
| `rules/typescript/*.md` | 5 | TypeScript source and compiler script | Coding style, hooks, patterns, security, testing |
| `rules/web/*.md` | 7 | Next.js/React UI and API surface | Coding style, design quality, hooks, patterns, performance, security, testing |

The hook rule files are guidance, not permission to install hooks. In particular,
Prettier, ESLint, Stylelint, and Playwright are absent from `package.json`; do
not create project hooks that call them as though they were repository tools.

## Runtime policy

- Keep the existing global ECC hook installation; do not duplicate it into the
  project settings file.
- Keep MCP servers and external connectors on demand. Their presence in a user
  profile is not evidence that FounderOS needs them in every session.
- Do not create a `skill-library` router: selective global discovery plus these
  inventories is sufficient, and no second installation system was requested.
- Project `CLAUDE.md` and `AGENTS.md` override conflicting generic global rules.

**DAILY total: 58 surfaces = 11 agents + 20 skills + 5 commands + 22 rules.**
