/**
 * Isolated wall-clock profile for recomputeMeasuresV2 (audit M3).
 *
 * Builds one in-memory LabStore with the smallest realistic cell: one tracked
 * TikTok creator, six video posts in one cell, and five real reads per post.
 * The sixth post has five earlier posts in its baseline cell; every read age
 * required by BASELINE_AGES_H is present. No network, files, or other stores.
 *
 * Run from the repository root:
 *   npx tsx scripts/profile-measures.ts
 */
import { performance } from 'node:perf_hooks';
import { recomputeMeasuresV2, type RecomputeResult } from '../lib/lab/measure/compute';
import { addCreator, BASE, DAY, emptyStore } from '../tests/helpers/lab-measure-world';

const ITERATIONS = 3;
const SINGLE_ITERATION_LIMIT_MS = 10 * 60 * 1000; // stop scheduling after 10 minutes in one iteration
const POSTS = 6; // MIN_CELL_N (5) earlier posts in the cell + the target post
const POSTS_EVERY_DAYS = 2;
const READ_AGES_H = [6, 24, 72, 168, 336] as const;
const AS_OF_MS = BASE + 60 * DAY;
const AS_OF = new Date(AS_OF_MS);

const ms = (value: number): string => value.toFixed(3);

/** Linear-interpolated percentile, p in [0, 1], over wall-clock milliseconds. */
function percentile(values: readonly number[], p: number): number {
  if (values.length === 0) throw new Error('percentile requires at least one value');
  const sorted = [...values].sort((a, b) => a - b);
  const rank = (sorted.length - 1) * p;
  const lo = Math.floor(rank);
  const hi = Math.ceil(rank);
  const fraction = rank - lo;
  return sorted[lo] + (sorted[hi] - sorted[lo]) * fraction;
}

function fixtureSize(store: ReturnType<typeof emptyStore>['store']) {
  let metricRows = 0;
  for (const rows of store.metrics.byPost().values()) metricRows += rows.length;
  const posts = store.posts.all();
  return {
    sources: store.sources.all().length,
    posts: posts.length,
    metricRows,
    creatorSnapshots: store.creatorSnapshots.all().length,
    readsPerPostTarget: READ_AGES_H.length,
    platforms: [...new Set(posts.map((p) => p.platform))].sort(),
    surfaces: [...new Set(posts.map((p) => p.contentType))].sort(),
  };
}

function main(): void {
  if (ITERATIONS < 3) throw new Error('ITERATIONS must be at least 3');
  const { db, store } = emptyStore();
  try {
    const created = addCreator(
      store,
      { id: 'profile-measures-creator', platform: 'tiktok', contentType: 'video', posts: POSTS, everyDays: POSTS_EVERY_DAYS, followers: 50_000, scale: 10_000 },
      READ_AGES_H,
      AS_OF_MS,
    );

    const size = fixtureSize(store);
    console.log(`fixture size: ${JSON.stringify(size)}`);
    console.log(`fixture: posts=${POSTS} readsPerPost=${READ_AGES_H.length} readAgesH=${READ_AGES_H.join(',')} postsEveryDays=${POSTS_EVERY_DAYS}`);
    console.log(`fixture postedAt: first=${created[0]?.postedAt ?? 'null'} last=${created[created.length - 1]?.postedAt ?? 'null'} asOf=${AS_OF.toISOString()}`);
    console.log(`iterations=${ITERATIONS} singleIterationLimitMs=${SINGLE_ITERATION_LIMIT_MS}`);

    const durationsMs: number[] = [];
    let lastResult: RecomputeResult | null = null;
    let overlong = false;
    let stopReason: string | null = null;

    for (let iteration = 1; iteration <= ITERATIONS; iteration++) {
      const startedAt = performance.now();
      let result: RecomputeResult;
      try {
        result = recomputeMeasuresV2(store, { now: AS_OF, asOf: AS_OF });
      } catch (error) {
        const elapsedMs = performance.now() - startedAt;
        console.error(`iteration ${iteration}: failed after ${ms(elapsedMs)} ms`);
        throw error;
      }
      const elapsedMs = performance.now() - startedAt;
      durationsMs.push(elapsedMs);
      lastResult = result;
      console.log(`iteration ${iteration}: ${ms(elapsedMs)} ms wall time result=${JSON.stringify(result)}`);

      if (elapsedMs > SINGLE_ITERATION_LIMIT_MS) {
        overlong = true;
        stopReason = `iteration ${iteration} exceeded 10 minutes (${ms(elapsedMs)} ms); stopped; percentiles are partial over ${durationsMs.length} completed iteration(s), including the over-long iteration`;
        break;
      }
    }

    if (durationsMs.length === 0) throw new Error('no timed iterations completed');
    const p50Ms = percentile(durationsMs, 0.5);
    const p95Ms = percentile(durationsMs, 0.95);
    const partial = durationsMs.length < ITERATIONS || overlong;
    if (!stopReason && partial) stopReason = `only ${durationsMs.length} of ${ITERATIONS} iterations completed`;

    console.log(`p50: ${ms(p50Ms)} ms`);
    console.log(`p95: ${ms(p95Ms)} ms`);
    console.log(`p50Ms=${ms(p50Ms)} p95Ms=${ms(p95Ms)}`);
    console.log(`perIterationMs=${JSON.stringify(durationsMs.map((x) => Number(ms(x))))}`);
    console.log(`partial=${partial}${stopReason ? ` caveat=${stopReason}` : ''}`);
    console.log(`lastResult=${JSON.stringify(lastResult)}`);
    if (stopReason) console.log(`CAVEAT: ${stopReason}`);
  } finally {
    db.close();
  }
}

main();
