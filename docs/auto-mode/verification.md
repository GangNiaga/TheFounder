# Verification report

Date: 2026-12-10  
Working tree: the repository was already heavily modified before this setup.
Existing changes were preserved; no baseline reset or clean checkout was used.

## Setup checks

| Check | Result | Evidence / limitation |
| --- | --- | --- |
| DAILY inventory created | PASS | `docs/auto-mode/daily.md`: 11 agents + 20 skills + 5 commands + 22 rules = 58 |
| LIBRARY inventory created | PASS | `docs/auto-mode/library.md`: 37 agents + 430 skills + 74 commands + 67 rules = 608 |
| Inventory completeness | PASS | 58 + 608 = 666 observed user-level Markdown surfaces; plugin duplicates excluded |
| No surface deletion | PASS | Removed count is 0; LIBRARY is retention/routing policy |
| No off-stack rules installed | PASS | Only documentation classifies them LIBRARY; no rules were copied into the project |
| No duplicate hooks installed | PASS | Existing global ECC hook config was read; no project hook was added |
| No new dependencies | PASS | No install command succeeded or was authorized; application manifests were not edited by this setup |
| `type-ai` adoption | REJECTED | npm registry 404; installed AI SDK/Zod retained |
| Ponytail adoption | REJECTED | Published metadata did not substantiate the claimed styling package; Tailwind/CSS variables retained |
| REA provider setup | NOT APPLICABLE | Complete source repository; no opaque shipped-artifact question |
| Research artifact | PASS (direct fallback) | `docs/auto-mode/research.md` uses primary local/registry/official sources; failed background-agent results were not assumed |
| Project settings file | BLOCKED | Normal Write/Skill attempts were denied by auto-mode classifier stage-2 errors; `.claude/settings.json` was not created |
| Settings JSON validation | NOT RUN | The target settings file does not exist; the reviewed intended JSON is preserved in `install-plan.md` |
| Settings active in current session | NOT CLAIMED | Session primary directory is `C:\`, not `C:\FounderOS`; creation alone would not prove loading |

## Runtime verification

### `npm test`

**FAIL — existing working tree.**

Observed runtime: Node.js `v22.24.0`, Vitest `v5.1.2`.

```text
Test Files  8 failed | 360 passed (368)
Tests       10 failed | 5170 passed | 8 skipped (5188)
Duration    275.47s
```

Observed failures:

- `tests/founderos-screens.test.ts`: suite cleanup hit Windows `EBUSY` unlinking
  a temporary demo SQLite database.
- `tests/dm-reply-route.test.ts`: two assertions received HTTP 403 where the
  tests expected 502 and 200.
- `tests/g-brand.test.ts`: three brand/appearance assertions failed.
- `tests/lab-fixtures-v2.test.ts`: one 30-second test timeout.
- `tests/lab-ledger-retention.test.ts`: one 30-second test timeout.
- `tests/lab-net-guard.test.ts`: one 60-second test timeout.
- `tests/no-personal-data.test.ts`: denylisted content was reported in
  `replica/brand.md`.
- `tests/os-mark.test.ts`: observed `TheFounder` where the test expected
  `FounderOS`.

No application code was changed by this setup, so these are failures of the
existing working tree rather than a demonstrated settings/docs regression. A
clean-baseline rerun was not performed; this report does not attribute each
failure to a particular earlier edit. The failing application behavior is not
fixed as part of harness setup.

### `npm run typecheck`

**NOT COMPLETE — execution blocked before TypeScript ran.**

PowerShell and Bash attempts were denied/timed out by the auto-mode classifier.
There is therefore no typecheck pass/fail claim and no compiler error output to
report. This is a harness availability blocker, distinct from the completed test
suite's failures.

## Remaining gaps

1. Apply the exact reviewed project settings through an approved configuration
   path when the classifier is available.
2. Validate that file as strict JSON and verify loading in a session rooted at
   `C:\FounderOS`.
3. Complete `npm run typecheck` and append the actual result.
4. Treat the ten existing test failures as separate application/test-maintenance
   work; do not silently alter tests or source during auto-mode setup.

**Setup status: documentation complete; permission application and typecheck are
blocked; the project test suite is red on the pre-existing working tree.**
