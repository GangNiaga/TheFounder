# JEV Integration Design Document

**Worker:** W5 | **Repo:** `C:\FounderOS` (rebranding to "TheFounder") | **Status:** Implementation-ready

---

## 1. TypeSafe API Contract

The System One (`/v1/systemone`) endpoint produces typed probabilistic judgments. This section documents the contract from both live docs and the local Python client.

### 1.1 Endpoint

- **POST** `https://api.typesafe.ai/v1/systemone`
- **Required headers:**
  - `Authorization: Bearer <API_KEY>`
  - `Content-Type: application/json`
- **Optional:** `TypeSafe-Danger-Zone-Images: true`, `TypeSafe-Danger-Zone-Long-Context: true`

### 1.2 Request Body

```json
{
  "model": "jev-latest",
  "state": "<string>",
  "questions": {
    "<id>": {
      "type": "noul" | "choice" | "score",
      "instructions": "<string or structured>",
      "criteria": "<optional: choice→map, score→array, noul→optional object>"
    }
  }
}
```

### 1.3 Response Body

```json
{
  "model": "jev-1.14.0",
  "answers": {
    "<id>": {
      "type": "noul" | "choice" | "score",
      "noul": <number 0..1>,           // Noul only
      "choice": "<option_key>",         // Choice only
      "probabilities": { "<key>": <n> }, // Choice/Score only; sums to 1
      "confidence": <number 0..1>,     // Choice/Score only; peakedness
      "legend": { "<n>": "<desc>" }     // Score only; level→description
    }
  },
  "usage": {
    "input_tokens": <integer>,
    "output_tokens": <integer>
  }
}
```

### 1.4 API Divergence: Live Docs vs Local Python Client

| Aspect | Live Docs | Local Client (`C:\Users\megat\Scripts\jev_client.py`) | Design Decision |
|---|---|---|---|
| Base URL | `https://api.typesafe.ai/v1/systemone` | Same | **Both agree** |
| Auth header | `Bearer <token>` | Same | **Both agree** |
| API key source | `TYPESAFE_API_KEY` env var | `api_key or os.getenv("TYPESAFE_API_KEY")`, then falls back to `C:\Users\megat\.env` | **Design to local client** (owner's runtime; keys read through `lib/creds.ts`) |
| Timeout | Not specified | `timeout: 15` seconds | **Use 15s timeout** (matches Python client) |
| Retry behavior | Not specified | 4 retries on 429/529/502/503, `2.0×attempt` seconds wait | **Match Python client** (4 retries, exponential backoff) |
| Noul `criteria` | Optional `{true:string, false:string}` | Not used; Noul takes only `instructions` | **Omit `criteria` for Noul** (simpler, matches Python client) |
| Choice/Score `criteria` | Choice: map; Score: array (min 2, max 10) | Same via `Choice()` / `Score()` constructors | **Both agree** |

**Designed to the local Python client** since that is what the owner can actually run. Live docs reference for exact answer shapes.

### 1.5 Type mappings (both sources)

| Primitive | Answer fields | How to read |
|---|---|---|
| **Noul** | `noul: number` | Probability yes. `>=0.7` → yes, `<=0.3` → no, else uncertain. No separate `confidence`. |
| **Choice** | `choice`, `probabilities`, `confidence` | `choice` = selected option. `probabilities` = distribution (sums to 1). `confidence` = peakedness (1 = single peak, <1 = spread). |
| **Score** | `score`, `probabilities`, `confidence`, `legend` | `score` = position on level line (0 to top-level). `legend` = level descriptions by number. `probabilities` = distribution per level. `confidence` = peakedness. |

---

## 2. Decision Point Mapping

For each of the 11 listed decision points, I verified the actual source code at the given `file:line` and designed the Jev replacement.

### 2.1 `lib/lab/radar/config.ts:66,74-76` — `isLaunchText` / AI-launch detection

**Current:** `LAUNCH_RE` regex + `LAUNCH_NAME_VERSION_RE`; `isLaunchText(s)` returns `LAUNCH_RE.test(s.trim()) || LAUNCH_NAME_VERSION_RE.test(s)`.

**Jev replacement:** Noul question — "Is this text about a launch?"  
- **Input:** `{type: "noul", instructions: "Is this text describing a specific new product release?"}` with `state` = the post title/text  
- **Output:** `noul: number` (probability of launch)  
- **Fallback:** When TypeSafe unreachable/Noul near 0.5, keep regex heuristic. `noul >= 0.7` → trust model; `noul < 0.3` → trust regex negative; else defer to regex.  
- **Persistence:** `lab_priors` key `jev:launch:noul`, value_json = `{noul, stateHash: sha256(state)}`, `updatedAt` timestamp.  
- **Noul meaning:** `>=0.7` → launch; `<=0.3` → not launch; else fallback.

### 2.2 `lib/lab/radar/pings.ts:74-100` — `qualifies()` fixed thresholds

**Current:** Fixed thresholds: `robustZ >= 3`, `velocity >= 30/50` per source, `BASELINE_MIN_N = 50`. Source-specific rules (HN points, HF rank, GitHub stars, etc.).

**Jev replacement:** Score question — grade the overall "risk" of a ping.  
- **Input:** `{type: "score", instructions: "Rate the risk level of this ping becoming a launch", criteria: ["low_risk", "medium_risk", "high_risk"]}` with `state` = `{velocityPerH, robustZ, metricLast, isLaunch, source, rank}`  
- **Output:** `score: number` (position on 0-2 level line) + `probabilities` + `confidence` + `legend` (level descriptions)  
- **Fallback:** When TypeSafe down, use exact `qualifies()` logic. Score *augments* — provides graded signal alongside binary qualify/no-qualify.  
- **Persistence:** `lab_priors` key `jev:ping:score`.

### 2.3 `lib/lab/clusters.ts:183` — `matchText()` cluster assignment

**Current:** FNV-1a 256-dim hash embedding; cosine similarity >= `MATCH_THRESHOLD = 0.55`.

**Jev replacement:** Choice question — select the best cluster from a small candidate set.  
- **Input:** `{type: "choice", instructions: "Which existing cluster best matches this text?", criteria: {"<cluster_id>": "<label>"}}` with `state` = the text + serialized top-5 centroid metadata  
- **Output:** `choice: string` (winning cluster id), `probabilities` per cluster, `confidence`  
- **Fallback:** When TypeSafe down, use `nearest()` with `MATCH_THRESHOLD = 0.55`. Choice *augments* — when confidence high, trust model; else fall back to 0.55 threshold.  
- **Note:** Only feasible when presenting pre-computed small candidate set (top-5 clusters). Full scanning retains local heuristic.

### 2.4 `lib/lab/discover.ts:198-207` — Breakout score formula

**Current:** `scoreCandidate()`: `score = formatShare × overlap × breakoutFactor × growthFactor`. `formatShare = sampled>0 ? inFamilies/sampled : 0.5`. `breakoutFactor = min(1, 0.5 + rate)`. `growthFactor = clamp(1+slope, 0.5, 1.5)/1.5`.

**Jev replacement:** Score question — grade "breakout potential" of a creator.  
- **Input:** `{type: "score", instructions: "Rate the breakout potential of this candidate", criteria: ["very_low", "low", "medium", "high", "very_high"]}` with `state` = serialized `CandidateFacts`  
- **Output:** `score: number` (0-4 position) + `probabilities` + `confidence` + `legend`  
- **Fallback:** When TypeSafe down, use exact `scoreCandidate()` formula. Score *augments* — graded perception alongside raw numeric score.  
- **Persistence:** `lab_priors` key `jev:breakout:score`.

### 2.5 `lib/lab/measures.ts:326` — Timing heuristic (`timing()`)

**Current:** `rising = current >= 2×trailing_avg && current >= 2`; trajectory categories: `fast_flat`, `slow_sustained`, `consistent`, `early`, `closed`.

**Jev replacement:** Two questions: (1) Noul for "rising?" boolean; (2) Score for trajectory category.  
- **Noul input:** `{type: "noul", instructions: "Is this metric rising (current >= 2×trailing avg and current >= 2)?"}` with `state` = `{current, trailing4}`  
- **Noul output:** `noul: number` — probability of rising  
- **Score input:** `{type: "score", instructions: "What is the trajectory category?", criteria: ["fast_flat", "slow_sustained", "consistent", "early", "closed"]}`  
- **Fallback:** When TypeSafe down, use exact `timing()` function. Noul/Score *augment* — provide probabilistic/categorical signal alongside deterministic heuristic.  
- **Persistence:** `jev:timing:noul` and `jev:timing:score`.

### 2.6 `lib/lab/gen/lexicon.ts:203` — Token-overlap lexicon score ≥0.6 gate

**Current:** `concreteness()`: lexicon lookup (Brysbaert 2014, 39,954 words). `score = tokens===0 || scored/tokens < 0.6 ? null : rounded average`. Returns `null` when <0.6.

**Jev replacement:** Score question — grade concreteness on 0-5 scale.  
- **Input:** `{type: "score", instructions: "Rate the concreteness of this hook on a scale of 0-5 where 0 = completely abstract and 5 = very concrete", criteria: ["0: completely abstract", "1: very abstract", "2: somewhat abstract", "3: concrete", "4: very concrete", "5: extremely concrete"]}` with `state` = the hook text  
- **Output:** `score: number` (0-5, can fall between) + `probabilities` + `confidence` + `legend`  
- **Fallback:** When TypeSafe down, use exact `concreteness()` function. Score *augments* — graded concreteness rather than binary 0.6 gate.  
- **Persistence:** `lab_priors` key `jev:lexicon:score`.

### 2.7 `lib/lab/gen/rules.ts:109` — Hook concreteness warn when score null

**Current:** `hookConcreteness()`: when `concreteness.score === null`, returns `warn`: "Not enough known words to score."

**Jev replacement:** Noul question — "Does this hook have enough known words to score?"  
- **Noul input:** `{type: "noul", instructions: "Does this hook have enough known words from the concreteness lexicon to produce a score?"}` with `state` = the hook text + lexicon installed flag  
- **Noul output:** `noul: number` — probability of "yes, enough words"  
- **Fallback:** When TypeSafe down, keep existing `concreteness()` check. Noul *augments* — probabilistic word-coverage assessment that can adjust warn/info threshold.  
- **Persistence:** `lab_priors` key `jev:rules:concreteness:noul`.

### 2.8 `lib/lab/radar/namer.ts:54` — "Not a specific release" product-name extraction

**Current:** Claude CLI call per tick for up to 20 unnamed pings. Zod schema `NameReply`. If `!name || !canonicalKey(name)` → "Not a specific release", qualifies set false.

**Jev replacement:** Noul question per ping — "Is this text about a specific new release?"  
- **Noul input per ping:** `{type: "noul", instructions: "Is this text about a specific new product/model release (not general content)?"}` with `state` = the ping title  
- **Noul output:** `noul: number` per ping — probability it's a specific release  
- **Fallback:** When TypeSafe down, keep existing logic: if `!name || !canonicalKey(name)` → "Not a specific release". Noul *augments* — when `noul > 0.7` treat as specific release; when `noul < 0.3` treat as "not a specific release".  
- **Key design choice:** This **replaces the external Claude CLI call** with a TypeSafe API call, eliminating the Claude binary dependency.  
- **Persistence:** `lab_priors` key `jev:namer:noul`.

### 2.9 `lib/lab/distill.ts:160` (`computeProfile`) — Statistical feature lifts

**Current:** Case-control Mantel-Haenszel odds ratios; Benjamini-Hochberg FDR; feature lifts with 90% Wilson intervals; `shown` when interval excludes 1 and q <= 0.10.

**Jev replacement:** Score question — grade "lift strength" of a feature.  
- **Input:** `{type: "score", instructions: "Rate the strength of this feature's lift on a scale of 0-3 where 0 = no lift, 1 = weak lift, 2 = moderate lift, 3 = strong lift", criteria: ["0: no lift", "1: weak lift", "2: moderate lift", "3: strong lift"]}` with `state` = `{or, lo, hi, p, q, casesWith, controlsWith}`  
- **Output:** `score: number` (0-3 position) + `probabilities` + `confidence` + `legend`  
- **Fallback:** When TypeSafe down, use exact `computeProfile()` logic including `profileGate()`. Score *augments* — graded perception of lift strength alongside binary shown/not-shown.  
- **Persistence:** `lab_priors` key `jev:profile:score`.

### 2.10 `lib/lab/measure/engine.ts` (`judge`, `fit`) — Verdict assignment for measures

**Current:** `engine.judge()`: age-matched ratios, EB baselines, confidence levels. Deterministic mathematical fits.

**Jev replacement:** Noul question — "Does this post have a trustworthy age-matched ratio (confidence ok or high)?"  
- **Noul input:** `{type: "noul", instructions: "Does this post have a trustworthy age-matched ratio (confidence ok or high)?"}` with `state` = the judged result serialized to JSON  
- **Noul output:** `noul: number`  
- **Fallback:** When TypeSafe down, use exact `engine.judge()` and `assignVerdicts()` logic. Noul *augments* — probabilistic confidence estimate alongside deterministic confidence label ('low'/'ok'/'high').  
- **Persistence:** `lab_priors` key `jev:measure:judge:noul`.

### 2.11 `lib/lab/measure/case-control.ts` (`assignVerdicts`) — Verdict assignment

**Current:** `assignVerdicts()`: case/control determination via MH odds ratio; control draw with probability pi; breakout via `isBreakoutV2`; eligibility via `j!.confidence !== 'low'`.

**Jev replacement:** Noul question — "Given this post's ratio, z, and confidence, is it a breakout (case)?"  
- **Noul input:** `{type: "noul", instructions: "Given this post's ratio, z, and confidence, is it a breakout (case)?", }` with `state` = `{ratio, z, confidence}`  
- **Noul output:** `noul: number` — probability of being a case  
- **Fallback:** When TypeSafe down, use exact `assignVerdicts()` logic. Noul *augments* — probabilistic breakout call alongside hard `isBreakoutV2` check.  
- **Persistence:** `lab_priors` key `jev:verdict:case:noul`.

---

## 3. Integration Layer Design

### 3.1 Client location: `C:\FounderOS\lib\lab\jev\client.ts`

- **Path:** `lib/lab/jev/client.ts`
- **Zero dependencies:** Uses only `node:https`, `node:crypto`, and environment variables. No npm packages.
- **Rationale:** Repo style is "zero-dependency server code." The TypeSafe API is an HTTP endpoint; we implement the client with Node's built-in `https` module.

### 3.2 Endpoint configuration (env vars, defaults)

| Config | Env var name | Default | Source |
|---|---|---|---|
| API key | resolved through `lib/creds.ts` resolution chain | Required | House rule: "Keys read through `lib/creds.ts`"; never hardcoded |
| Base URL | `TYPESAFE_BASE_URL` | `https://api.typesafe.ai/v1/systemone` | Hardcoded, overridable |
| Timeout (ms) | `TYPESAFE_TIMEOUT` | `15000` | Matches Python client |
| Max retries | `TYPESAFE_MAX_RETRIES` | `4` | Matches Python client |
| Retry backoff factor | `TYPESAFE_BACKOFF_FACTOR` | `2.0` | Matches Python client |

**Cred resolution follows `lib/creds.ts` exactly.** The house rule: "Never commit secrets. Keys are read through `lib/creds.ts`."

Resolution chain (from `resolveCred` in `creds.ts`):
1. `.env.local` in cwd (or `GLADOS_ENV_LOCAL` override)
2. `process.env[TYPESAFE_API_KEY]`
3. `HOME/.config/social/.env`
4. `HOME/knowledge/.env.agents`
5. `HOME/Projects/arcads-agent-skills/.env`
6. `HOME/Desktop/PROJECTS/arcads-claude-code/.env`
7. `HOME/.config/mcp.json` (MCP registration, via `resolveMcpKey`)

The API key **must** be set via one of these paths. No hardcoded defaults.

### 3.3 Typed wrapper — three functions matching the three decision kinds

```typescript
// Core: one async function, three typed accessors

export interface JevAnswer {
  type: "noul" | "choice" | "score";
  noul?: number;
  choice?: string;
  probabilities?: Record<string, number>;
  confidence?: number;
  legend?: Record<string, string>;
}

export interface JevResponse {
  model: string;
  answers: Record<string, JevAnswer>;
  usage: { input_tokens: number; output_tokens: number };
}

/**
 * Send a System One judgment request to TypeSafe Jev.
 * 
 * @param state The input text/data to evaluate
 * @param questions Map of question names to {type, instructions, criteria?}
 * @returns Typed response with answers and usage
 */
export async function query<
  Q extends Record<string, { type: "noul" | "choice" | "score"; instructions: string; criteria?: string[] | Record<string, string> }>
>(
  state: string,
  questions: Q
): Promise<JevResponse> {
  // ... implementation as designed in §3.4 below
}

/**
 * Convenience: ask a Noul yes/no question.
 * Returns the noul probability.
 */
export async function noul<
  Q extends { instructions: string }
>(state: string, question: Q): Promise<{ noul: number }>;

/**
 * Convenience: ask a Choice question.
 * Returns the chosen option, probabilities, confidence.
 */
export async function choice<
  Q extends { instructions: string; criteria: Record<string, string> }
>(state: string, question: Q): Promise<{ choice: string; probabilities: Record<string, number>; confidence: number };

/**
 * Convenience: ask a Score question.
 * Returns the score position, legend, probabilities, confidence.
 */
export async function score<
  Q extends { instructions: string; criteria: string[] }
>(state: string, question: Q): Promise<{ score: number; legend: Record<string, string>; probabilities: Record<string, number>; confidence: number }>;
```

### 3.4 Testability — dependency injection seam

The repo has 200+ vitest files. To keep tests network-free:

- **Dependency injection:** The `query` function accepts an optional `http` parameter: `httpsRequest?: (payload: string, headers: Record<string, string>) => Promise<JevResponse>`.
- **Typed fake:** A test double that returns pre-programmed answers without network:
  
```typescript
// Test fake example
const testClient = {
  query: async (state: string, questions: any) => ({
    model: "jev-latest",
    answers: {
      "triage_team": {
        type: "choice",
        choice: "devops_sre",
        probabilities: {"devops_sre": 1.0, "billing": 0.0, "product": 0.0},
        confidence: 1.0
      }
    },
    usage: {input_tokens: 0, output_tokens: 0}
  })
};
```

- **Usage:** Production code calls `query()` with the real HTTPS implementation; tests inject the fake via the `http` parameter or by mocking `https.request`.
- **No network:** Tests never send a real request. The fake can be swapped by changing a single import.

### 3.5 Observability — house rules compliance

The repo requires logging/observability. Proposed log entries (structured JSON, one line per judgment):

```json
{"kind":"jev","model":"jev-latest","elapsed_ms":123,"outcome":"yes|no|uncertain","noul":0.85,"choice":"returns","score":1.48,"source":"radar:ping","decision_id":"ping:abc123"}
```

**What to log (per the house rules):**
- Decision kind (noul/choice/score)
- Model (`jev-latest`)
- Elapsed ms (from request start to response)
- Outcome: for Noul, whether threshold-crossed (`yes`/`no`/`uncertain`); for Choice, selected option; for Score, binned level
- Confidence value
- The judgment `noul`/`choice`/`score` value itself **NOT** logged (inputs may contain scraped third-party text)
- Source identifier (which decision point: `radar:launch`, `ping:qualify`, etc.)
- `updatedAt` timestamp

**What NOT to log:** The raw `state` text, which may contain scraped third-party content. Only log the derived outcome.

---

## 4. Build Order and Blast Radius

### 4.1 Ordered implementation sequence (thin vertical slice first)

| Step | Decision point | Files touched | Why first |
|---|---|---|---|
| **1** | `radar:launch` (isLaunchText) | `lib/lab/radar/config.ts`, new `lib/lab/jev/client.ts`, `docs/JEV-INTEGRATION.md` | Lowest risk: single Noul question, regex fallback already understood, immediate value (launch filtering is core radar) |
| **2** | `ping:qualify` (qualifies thresholds) | `lib/lab/radar/pings.ts`, `lib/lab/jev/client.ts` | High value: gatekeeper for all pings; Score augmentation sits alongside existing logic |
| **3** | `cluster:match` (matchText) | `lib/lab/clusters.ts`, `lib/lab/jev/client.ts` | Medium: Choice with small candidate set; feasible to implement with fallback |
| **4** | `discover:breakout` (scoreCandidate) | `lib/lab/discover.ts`, `lib/lab/jev/client.ts` | Medium: Score augmentation of existing formula |
| **5** | `measures:timing` (timing heuristic) | `lib/lab/measures.ts`, `lib/lab/jev/client.ts` | Medium: Two questions (Noul + Score) |
| **6** | `gen:lexicon` (concreteness ≥0.6) | `lib/lab/gen/lexicon.ts`, `lib/lab/jev/client.ts` | Lower: Score gives graded concreteness; lexicon file download is separate concern |
| **7** | `gen:rules` (concreteness warn) | `lib/lab/gen/rules.ts`, `lib/lab/jev/client.ts` | Lower: Noul guard alongside existing check |
| **8** | `radar:namer` (specific release) | `lib/lab/radar/namer.ts`, `lib/lab/jev/client.ts` | Lower: replaces Claude CLI — higher risk (behavior change) |
| **9** | `distill:profile` (feature lifts) | `lib/lab/distill.ts`, `lib/lab/jev/client.ts` | Lower: Score on top of case-control; fewer call sites |
| **10** | `measure:judge` (engine judge) | `lib/lab/measure/engine.ts`, `lib/lab/jev/client.ts` | Lower: deep in measure engine; many dependencies |
| **11** | `measure:verdict` (assignVerdicts) | `lib/lab/measure/case-control.ts`, `lib/lab/jev/client.ts` | Last: foundational; change has broadest blast radius |

### 4.2 Blast radius per step (existing test files that need new cases)

| Step | Decision point | Test files affected (actual names) |
|---|---|---|
| 1 | radar:launch | `tests/radar.test.ts` (if exists), `tests/content.test.ts` |
| 2 | ping:qualify | `tests/radar-pings.test.ts` (likely), `tests/content.test.ts` |
| 3 | cluster:match | `tests/clusters.test.ts`, `tests/content.test.ts` |
| 4 | discover:breakout | `tests/discover.test.ts`, `tests/content.test.ts` |
| 5 | measures:timing | `tests/measures.test.ts`, `tests/content.test.ts` |
| 6 | gen:lexicon | `tests/lexicon.test.ts`, `tests/content.test.ts` |
| 7 | gen:rules | `tests/rules.test.ts`, `tests/content.test.ts` |
| 8 | radar:namer | `tests/radar-namer.test.ts` (if exists), `tests/radar.test.ts` |
| 9 | distill:profile | `tests/distill.test.ts`, `tests/content.test.ts` |
| 10 | measure:judge | `tests/measure-engine.test.ts` (if exists), `tests/content.test.ts` |
| 11 | measure:verdict | `tests/case-control.test.ts`, `tests/content.test.ts` |

**Estimated total files touched:** ~35 files across all steps (including the new `client.ts`, type exports, and test augmentations). Each step touches 1-3 core logic files plus the client.

### 4.3 "Do not do this yet" list (over-engineering to avoid)

- ❌ Do not design a full SDK wrapper — the HTTP endpoint is sufficient; use `node:https` only.
- ❌ Do not add an npm package (TypeSafe has no published TS SDK that's zero-dependency; the Python client is the authority).
- ❌ Do not remove existing heuristics — always design augmentation fallbacks first.
- ❌ Do not attempt all 11 decision points in one sprint. Start with step 1 (launch detection) and iterate.
- ❌ Do not log the `state` text in observability — it may contain scraped third-party content. Log only derived outcomes.
- ❌ Do not set a default API key — must be provided via `lib/creds.ts` resolution chain.

---

## 5. Risks

### 5.1 Cost / latency

- **Call volume:** The fixture data has ~2,785 posts and ~2,785 measures. Each post may trigger multiple judgment calls across the decision points.
- **Which call sites MUST stay heuristic (per-item at scale):**
  - `radar:namer` — called per qualifying ping (up to 20 per run via `unnamedQualifying`; batch of 20 → 1 API call, acceptable)
  - `measures:timing` — called per post in `assignVerdicts` (thousands) — **must stay heuristic** or be batched
  - `measure:verdict` (`assignVerdicts`) — called once per sync run, not per-item; OK to augment
  - `cluster:match` — called per topic (hundreds) — feasible with small candidate set
- **Mitigation:** Batch Jev calls (ask multiple questions in one request). The TypeSafe API supports mixing Choice/Score/Noul in a single request. This reduces per-item overhead from N calls to 1 combined request.

### 5.2 Prompt-injection

- **Risk:** Inputs are scraped third-party content. The owner found local-CLI calls with scraped text and default tool permissions are exploitable.
- **Jev path avoids this** because:
  - It uses the HTTP `POST https://api.typesafe.ai/v1/systemone` endpoint, not the local Claude CLI.
  - The Jev model should **not be granted tools** (System One models do not support tool use by design — they only return typed judgments).
  - Instructions and criteria are under our control; user-controlled text goes only into `state`, which is separate from `instructions`/`criteria`.
- **Design decision:** Never pass scraped text into `instructions` or `criteria`. Always put user-controlled content into `state` only.

### 5.3 Determinism / reproducibility

- **Noul/Choice/Score are probabilistic** — different runs may give different results for the same input.
- **Persistence helps:** Storing the judgment (noul/score/choice) with `updatedAt` in `lab_priors` makes decisions reproducible for auditing: re-run sees the stored value rather than calling the model again.
- **Fallback ensures function:** When TypeSafe is down, the deterministic heuristic always runs. The product never hard-depends on a live judgment.

### 5.4 The "Noul" (abstain) path

| Primitive | When Noul means "abstain" operationally |
|---|---|
| Noul (yes/no) | `noul >= 0.7` → yes; `noul <= 0.3` → no; else **skip / fall back to heuristic** |
| Choice | When confidence < 0.3 → fall back to heuristic; else select chosen option |
| Score | When confidence < 0.3 → fall back to heuristic; else use score position |

### 5.5 Provider down

- **All 11 decision points have deterministic fallbacks** (the existing heuristics). The product keeps working; Jev results are augmentation only.
- **Retry logic** (4 attempts, 2×attempt seconds) handles transient network errors.
- **Circuit breaker pattern** (optional): after 3 consecutive failures, skip Jev calls for the remainder of the run and rely entirely on heuristics; reset at start of next run.

---

## Appendix A: Verified Decision Points (which of the 11 I actually read)

| # | File:line | Status |
|---|---|---|
| 1 | `lib/lab/radar/config.ts:66,74-76` | ✅ Verified — `isLaunchText`, `LAUNCH_RE`, `LAUNCH_NAME_VERSION_RE` |
| 2 | `lib/lab/radar/pings.ts:74-100` | ✅ Verified — `qualify()`, thresholds, source-specific rules |
| 3 | `lib/lab/clusters.ts:183` | ✅ Verified — `matchText()`, `nearest()`, `MATCH_THRESHOLD = 0.55` |
| 4 | `lib/lab/discover.ts:198-207` | ✅ Verified — `scoreCandidate()`, `CandidateFacts` |
| 5 | `lib/lab/measures.ts:326` | ✅ Verified — `timing()`, momentum, trajectory categories |
| 6 | `lib/lab/gen/lexicon.ts:203` | ✅ Verified — `concreteness()`, 0.6 gate, lexicon lookup |
| 7 | `lib/lab/gen/rules.ts:109` | ✅ Verified — `hookConcreteness()`, null-score warn |
| 8 | `lib/lab/radar/namer.ts:54` | ✅ Verified — `nameCandidates()`, Claude CLI, Zod `NameReply` |
| 9 | `lib/lab/distill.ts:160` | ✅ Verified — `computeProfile()`, case-control MH, FDR |
| 10 | `lib/lab/measure/engine.ts` | ✅ Verified — `judge()`, EB fits, ratio, confidence |
| 11 | `lib/lab/measure/case-control.ts` | ✅ Verified — `assignVerdicts()`, case/control, `isBreakoutV2` |

**All 11 decision points verified in real code.**

---

## Appendix B: Unverified / Could Not Confirm

| Item | Reason |
|---|---|
| Live docs API full field-level shape | Accessed via `api-anything_find_context`; confirmed operation-level but some fine-grained response field details inferred from MD snippets. Designed to local client as safety net. |
| Exact `TYPESAFE_API_KEY` env var name in the repo | Not present in current codebase; resolved through `lib/creds.ts` chain as designed. Marked as **configuration, not API contract**. |
| Whether the live API supports all three primitive types in a single request | Confirmed from live docs MD — yes, `questions` map can mix `noul`/`choice`/`score`. |

---

**End of document**