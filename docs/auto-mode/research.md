# Primary-source research

Date: 2026-12-10  
Target: FounderOS auto-mode setup and the requested `type-ai`, Ponytail, REA, and
Superpowers surfaces.

## Decision summary

| Requested surface | Decision | Primary evidence |
| --- | --- | --- |
| `type-ai` | **Do not install; retain as LIBRARY reference only** | The npm registry returned 404 for `type-ai`; the installed AI SDK 6 and Zod already provide the relevant typed AI primitives |
| `ponytail` | **Do not install or migrate styling** | The published npm package metadata does not match the skill's claimed styling API; FounderOS already has token-based Tailwind themes |
| `reverse-engineer-anything` | **Skip REA for this repository audit** | The target is a complete source tree, not an opaque shipped binary/package or a runtime-evidence question |
| Superpowers workflows | **Keep relevant workflows; preserve operator/project precedence** | Existing skills support planning, TDD, debugging, review, and verification; project instructions require autonomous execution |
| Claude auto mode | **Use narrow project permissions; do not set `defaultMode`** | Official documentation says project/local settings cannot force `auto`, and auto mode still uses a safety classifier |

## 1. `type-ai` versus the installed AI SDK

### Registry finding

Requests to the npm registry endpoints `https://registry.npmjs.org/type-ai` and
`https://registry.npmjs.org/type-ai/latest` returned HTTP 404 during this audit.
Therefore the `createAI()` examples in the local `type-ai` skill are not evidence
of an installable `type-ai` package API. This is a point-in-time registry result,
not a claim that the name can never be published.

Primary source: [npm registry package endpoint](https://registry.npmjs.org/type-ai).

### What FounderOS already uses

`package.json` declares `ai` `^6.0.208` and `zod` `^4.6.7`.
`node_modules/ai/package.json` identifies the installed version as 6.0.208 and
accepts Zod `^3.25.76 || ^4.1.8`.

`lib/connectors/llm.ts` dynamically imports `generateText`, `tool`,
`stepCountIs`, and `gateway` from `ai`. It passes Zod schemas through
`inputSchema`, stops tool loops with `stepCountIs(6)`, and matches tool results
to calls by `toolCallId`. These are current AI SDK 6 patterns; no package
replacement is needed.

The current `LlmToolSpec` erases some generic type information by using
`z.ZodTypeAny` and `Record<string, unknown>`. Strengthening that boundary could
be a separate typed-refactor task with tests. It is not required for auto-mode
setup and was not changed.

### AI SDK 6 facts that matter

The installed first-party documentation states:

- Prefer `generateText` or `streamText` with `Output.object({ schema })` for
  structured output. `generateObject` and `streamObject` are deprecated in AI
  SDK 6.
- Final structured output is schema-validated. Values in `partialOutputStream`
  cannot be schema-validated while incomplete, so the `type-ai` skill's implied
  incremental-validation guarantee must not be copied blindly.
- `Output.array()` supports `elementStream`; completed elements are validated.
- `tool()` connects `inputSchema` to the inferred `execute` argument. Tools also
  support features including `strict`, `outputSchema`, and approval controls.
- Structured output can be combined with tools; output generation counts as a
  step for `stopWhen` budgeting.
- `generateText` supports `maxRetries` (default 2), `timeout` controls, and an
  `abortSignal`.
- `ai/test` exports `MockLanguageModelV3`, mock helpers, and stream simulation
  for deterministic tests.

Installed primary sources:

- `node_modules/ai/docs/03-ai-sdk-core/10-generating-structured-data.mdx`
- `node_modules/ai/docs/03-ai-sdk-core/15-tools-and-tool-calling.mdx`
- `node_modules/ai/docs/03-ai-sdk-core/55-testing.mdx`
- `node_modules/ai/docs/07-reference/01-ai-sdk-core/01-generate-text.mdx`
- `node_modules/ai/docs/07-reference/01-ai-sdk-core/20-tool.md`
- `node_modules/ai/docs/07-reference/01-ai-sdk-core/28-output.mdx`
- `node_modules/ai/docs/08-migration-guides/24-migration-guide-6-0.mdx`

Project evidence also shows an existing typed strict-JSON pattern:
`lib/creative-engine/claude.ts` parses Claude CLI JSON, applies Zod
`safeParse`, and retries once with validation feedback. `lib/wizard/claude.ts`
validates CLI envelopes and supports session/usage handling. These local
integrations should be preserved rather than wrapped in an unverified package.

## 2. Ponytail versus the existing design system

### Registry finding

The npm registry has a package named `ponytail`, but the package inspected at
version 1.0.57 describes itself as **"Rethinking maintenance of multiple
sites."** Its published manifest has `main: "index.js"` and did not expose the
`types`, `module`, `exports`, or keyword evidence expected from the skill's
claimed TypeScript styling library. No evidence was found for the documented
`ponytail/vite` or `ponytail/next` exports.

This does not prove what every file in that package does. It does prove that the
registry metadata is insufficient to justify treating it as the API described by
the local skill. Installing it would be an unjustified supply-chain and migration
risk.

Primary sources:

- [npm registry metadata](https://registry.npmjs.org/ponytail)
- [versioned package manifest](https://unpkg.com/ponytail@1.0.57/package.json)

### Existing styling is already zero-runtime and themeable

`tailwind.config.ts` maps `os.*` color utilities to CSS variables such as
`var(--bg)`, `var(--surface)`, and `var(--accent)`. `app/globals.css` defines the
theme values, and `postcss.config.mjs` already wires Tailwind and Autoprefixer.
The project rule is explicit: colors are tokens and raw component hex values are
not allowed.

Tailwind generates CSS at build time; the existing theme switch changes custom
properties without introducing a CSS-in-JS runtime. A Ponytail migration would
add churn without a demonstrated capability or performance need.

## 3. Why REA was not run

The REA skill itself directs ordinary complete-source repository analysis away
from binary/provider setup. FounderOS source, installed package documentation,
configuration, and tests were available. There was no shipped-artifact claim
that required decompilation or runtime observation.

Accordingly, no REA registration, provider installation, `npx` download, or
binary analysis was performed. The skill remains LIBRARY for an explicit future
artifact target.

## 4. Auto-mode permission design

Official Claude Code documentation establishes:

- Auto mode reduces routine prompts but uses a separate classifier to review
  actions; it is not a guarantee of safety.
- `permissions.defaultMode: "auto"` does not take effect from project
  `.claude/settings.json` or `.claude/settings.local.json`.
- Narrow project allow/ask/deny rules can be layered on the selected mode.
- Bash and PowerShell permission rules use the same rule shape. A trailing ` *`
  matches both the bare command and arguments.
- Explicit `ask` rules still prompt where prompting is available, and `deny`
  rules apply across modes.
- Project settings are loaded from the session's primary project directory. A
  session launched at `C:\` is not evidence that FounderOS project settings were
  loaded.

Primary sources:

- [Permission modes](https://code.claude.com/docs/en/permission-modes)
- [Settings](https://code.claude.com/docs/en/settings)
- [Permissions](https://code.claude.com/docs/en/permissions)

The resulting design allows routine verification and metadata/documentation
reads, asks for dependency/server/git side effects, and denies direct reads of
real env files, the workspace database directory, and local content media.
`.env.example` deliberately remains readable.

## 5. Research limitations

The requested background research agent failed before producing findings, so no
agent result was assumed. The conclusions above come from direct reads of local
source/installed documentation and first-party registry/Claude documentation.
No credentials or private repository content were sent to an external service.
