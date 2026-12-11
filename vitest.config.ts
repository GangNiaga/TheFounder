import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: {
    alias: {
      'next/font/local': path.resolve(__dirname, 'tests', 'stubs', 'next-font-local.ts'),
      // simple-icons is a very large ESM package rolldown/oxc in vitest can't parse.
      // Stubbed so brand-logos.tsx (used by integrations page) imports cleanly.
      'simple-icons': path.resolve(__dirname, 'tests', 'stubs', 'simple-icons.ts'),
      '@': path.resolve(__dirname, '.'),
    },
  },
  // Vitest 5 uses Oxc; set its JSX runtime explicitly so tsconfig's Next.js
  // `jsx: preserve` setting does not leak into server-side component tests.
  oxc: {
    jsx: {
      runtime: 'automatic',
      development: false,
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    // The lab fixture world (2785 posts, 14k metric reads, measures recomputed over the whole
    // corpus) takes several seconds to build, and several tests build one each. The default 5s
    // timeout cuts them off mid-build on any machine; the work is CPU-bound and deterministic, so
    // the budget is raised rather than the work skipped.
    testTimeout: 30_000,
    hookTimeout: 30_000,
    env: {
      GLADOS_ENV_LOCAL: path.resolve(__dirname, 'tests', '.env.local.does-not-exist'),
      GLADOS_MODE_FILE: path.resolve(__dirname, 'tests', '.glados-mode.does-not-exist'),
      GLADOS_DEFAULT_MODE: 'real',
      CREATIVE_ENGINE_MIGRATE: '0',
    },
  },
});
