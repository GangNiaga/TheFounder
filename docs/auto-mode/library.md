# LIBRARY inventory

Date: 2026-12-10  
Scope: user-level ECC surfaces under `~/.claude`, evaluated against FounderOS.

LIBRARY means retained and available for explicit/search-driven use. Nothing in
this inventory is a deletion recommendation. Plugin-provided duplicates are not
counted as additional user-level files.

## Agents — 37 LIBRARY

The 11 defaults are listed in [daily.md](daily.md). These 37 remain available:

| Group | Agents | Evidence and reason |
| --- | --- | --- |
| General specialist workflows | `a11y-architect`, `chief-of-staff`, `code-simplifier`, `comment-analyzer`, `conversation-analyzer`, `docs-lookup`, `gan-evaluator`, `gan-generator`, `gan-planner`, `harness-optimizer`, `loop-operator`, `opensource-forker`, `opensource-packager`, `opensource-sanitizer`, `performance-optimizer`, `pr-test-analyzer`, `refactor-cleaner`, `seo-specialist`, `silent-failure-hunter`, `type-design-analyzer` | Useful for a named audit or workflow, but not required as a default for every code session. Use installed Next.js docs first where `AGENTS.md` requires them. |
| Database/domain-specific | `database-reviewer`, `healthcare-reviewer` | The database agent is PostgreSQL/Supabase-oriented while FounderOS uses SQLite directly; no clinical/PHI product requirement was found. |
| Off-stack build/review | `cpp-build-resolver`, `cpp-reviewer`, `csharp-reviewer`, `dart-build-resolver`, `flutter-reviewer`, `go-build-resolver`, `go-reviewer`, `java-build-resolver`, `java-reviewer`, `kotlin-build-resolver`, `kotlin-reviewer`, `python-reviewer`, `pytorch-build-resolver`, `rust-build-resolver`, `rust-reviewer` | No corresponding application manifests or source stacks were found. The native `better-sqlite3` dependency does not make this a C++ application. |

Count check: 20 general specialists + 2 database/domain specialists + 15
off-stack build/review agents = 37 unique agents.

## Skills — 430 LIBRARY

The 20 DAILY skills are listed in [daily.md](daily.md). Every other observed
`~/.claude/skills/*/SKILL.md` remains LIBRARY. Important groups include:

| Group | Examples | Evidence and routing rule |
| --- | --- | --- |
| Requested but not adoptable as packages | `type-ai`, `ponytail` | Their example package APIs do not match registry/installed evidence. Use AI SDK 6 + Zod and Tailwind/CSS variables instead. See [research.md](research.md). |
| Shipped-artifact analysis | `reverse-engineer-anything` | FounderOS is a complete source repository; ordinary repository analysis is sufficient. Use REA only for an explicit binary/package/runtime-evidence target. |
| Generic founder/clone pack | `THEFOUNDER-*` | Skill bodies describe business planning and clean-room cloning into a separate `THEFOUNDER/` output tree. No such tree exists in this repo. Name similarity alone is not repo evidence. |
| Other-project custom skills | `adding-maria-tools`, `building-puspa-api-routes`, `creating-puspa-modules`, `managing-puspa-database`, `masking-puspa-pii`, `writing-puspa-tests` | Their own paths/descriptions target PUSPA-Z/Maria, not FounderOS. |
| ORM and alternate databases | `prisma-patterns`, `postgres-patterns`, `supabase`, `supabase-postgres-best-practices`, `mysql-patterns`, `redis-patterns`, `clickhouse-io` | `better-sqlite3` is the observed data layer; none of these is a default dependency. |
| Off-language/framework stacks | Django, FastAPI, Flask/Python, Go, Rust, Java/Spring/Quarkus, Kotlin/Android, Dart/Flutter, Swift/SwiftUI, PHP/Laravel, .NET, C/C++, Angular, Nuxt, Vue, React Native, and similar skills | No matching application stack was found. Keep for other repositories or an explicit future migration. |
| Next.js/build specialists | `nextjs-turbopack`, `vercel-*`, deployment and performance specialists | Next.js is active, but these are task-specific. Consult `node_modules/next/dist/docs/` before Next.js code changes as required by `AGENTS.md`. |
| Integration and external-service workflows | Slack, Notion, Stripe, Vercel, GitHub, media generation, social, browser, research, and MCP-specific skills | FounderOS has many optional connectors, but credentials and external side effects are task-specific and must remain explicit. |
| Setup, governance, autonomous loops, audits, and cleanup | `agent-sort`, `configure-ecc`, `skill-stocktake`, `strategic-compact`, `autonomous-loops`, `agentic-os`, open-source release workflows, and related surfaces | Useful on demand, not a reason to add persistent automation or another installation layer. |
| Design and content specialists | Video, slides, canvas, brand, marketing, SEO, writing, and domain-business workflows | The product has content features, but these workflows are invoked by a concrete user outcome rather than loaded for ordinary engineering. |
| All remaining skills | The unlisted balance of the 450-file local inventory | Retain without deletion. Promote only when new repository evidence justifies DAILY status. |

This grouped inventory intentionally avoids copying 430 skill bodies or claiming
that each was semantically reviewed. The exact count comes from filesystem
inventory; named exclusions were checked against repository evidence.

## Commands — 74 LIBRARY

All commands except `tdd`, `verify`, `code-review`, `build-fix`, and `e2e` remain
compatibility/search surfaces:

- **Off-stack language shims:** `cpp-build`, `cpp-review`, `cpp-test`,
  `flutter-build`, `flutter-review`, `flutter-test`, `go-build`, `go-review`,
  `go-test`, `gradle-build`, `kotlin-build`, `kotlin-review`, `kotlin-test`,
  `python-review`, `rust-build`, `rust-review`, `rust-test`.
- **General/specialist shims:** `agent-sort`, `aside`, `checkpoint`, `claw`,
  `context-budget`, `devfleet`, `docs`, `eval`, `evolve`, `feature-dev`,
  `gan-build`, `gan-design`, `harness-audit`, `hookify`, `hookify-configure`,
  `hookify-help`, `hookify-list`, `instinct-export`, `instinct-import`,
  `instinct-status`, `jira`, `learn`, `learn-eval`, `loop-start`, `loop-status`,
  `model-route`, `multi-backend`, `multi-execute`, `multi-frontend`, `multi-plan`,
  `multi-workflow`, `orchestrate`, `plan`, `pm2`, `projects`, `promote`,
  `prompt-optimize`, `prp-commit`, `prp-implement`, `prp-plan`, `prp-pr`,
  `prp-prd`, `prune`, `quality-gate`, `refactor-clean`, `resume-session`,
  `review-pr`, `rules-distill`, `santa-loop`, `save-session`, `sessions`,
  `setup-pm`, `skill-create`, `skill-health`, `test-coverage`, `update-codemaps`,
  `update-docs`.

Reason: `~/.claude/AGENTS.md` identifies skills as canonical and commands as a
legacy compatibility surface. LIBRARY avoids duplicate workflow maintenance.

## Rules — 67 LIBRARY

| Rule surface | Count | Evidence |
| --- | ---: | --- |
| `rules/cpp`, `csharp`, `dart`, `golang`, `java`, `kotlin`, `perl`, `php`, `python`, `rust`, `swift` | 55 | Eleven off-stack language sets, five files each; no corresponding FounderOS application stack |
| `rules/zh/*.md` | 11 | Translations/duplicates of common guidance; not an additional language stack |
| `rules/README.md` | 1 | Catalog/install documentation, not a runtime rule |

The 22 common, TypeScript, and web rules in [daily.md](daily.md) are the only
DAILY rule files.

## Hooks, scripts, and extras — retained, not duplicated

- Existing global ECC hook configuration already covers session lifecycle,
  quality checks, policy/secret protection, and observation. Keep it user-level;
  do not copy its plugin-oriented command strings into FounderOS.
- Do not install formatter/linter/browser hooks for tools absent from
  `package.json`.
- MCP configurations, examples, templates, and specialist helper scripts remain
  on-demand extras. No new persistent service, scheduler, or MCP registration is
  part of this setup.

**LIBRARY total: 608 surfaces = 37 agents + 430 skills + 74 commands + 67 rules.**  
**Inventory total: 666 = 58 DAILY + 608 LIBRARY.**  
**Removed: 0.**
