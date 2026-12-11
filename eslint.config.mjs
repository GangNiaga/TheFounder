import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

/**
 * ESLint flat config (ESLint 9 + eslint-config-next 16).
 *
 * Replaces .eslintrc.json/.eslintignore: Next 16 removed `next lint`, and
 * `@next/eslint-plugin-next` now ships flat config only (see
 * node_modules/next/dist/docs/app/api-reference/config/eslint.md and
 * node_modules/next/dist/docs/app/guides/upgrading/version-16.md, "ESLint Flat
 * Config" + "`next lint` Command").
 *
 * Two deliberate parity decisions keep `npm run lint:ci -- --max-warnings 700`
 * meaning exactly what it meant on Next 14:
 *
 * 1. Scope. `next lint` only ever linted `app`, `pages`, `components`, `lib`,
 *    `src`; the `lint`/`lint:ci` scripts name those directories for that
 *    reason. `eslint .` would additionally sweep `tests/`, `scripts/`,
 *    `founderos/` and the root config files, which were never covered.
 *
 * 2. Rules. eslint-config-next 16 pulls `eslint-plugin-react-hooks`'s v6
 *    "recommended" set, which adds 15 React Compiler rules
 *    (`react-hooks/refs`, `set-state-in-effect`, `purity`, ...). Those rules
 *    did not exist in the v4 plugin this project was written against and are
 *    `error` there, so they would fail the gate on pre-existing code. They are
 *    switched off here to restore the v4 surface: `rules-of-hooks` (error) plus
 *    `exhaustive-deps` (warn). Adopting them is a separate refactor.
 *
 * Everything the old .eslintrc.json pinned to `warn` stays `warn`, and ESLint 8's
 * default of not reporting unused disable directives is restored via
 * `linterOptions` (ESLint 9 warns about them by default, which would invent 12
 * new warnings in otherwise clean files).
 */
const COMPILER_RULES_OFF = {
  'react-hooks/static-components': 'off',
  'react-hooks/use-memo': 'off',
  'react-hooks/preserve-manual-memoization': 'off',
  'react-hooks/immutability': 'off',
  'react-hooks/globals': 'off',
  'react-hooks/refs': 'off',
  'react-hooks/set-state-in-effect': 'off',
  'react-hooks/set-state-in-render': 'off',
  'react-hooks/error-boundaries': 'off',
  'react-hooks/purity': 'off',
  'react-hooks/config': 'off',
  'react-hooks/gating': 'off',
  'react-hooks/incompatible-library': 'off',
  'react-hooks/unsupported-syntax': 'off',
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    linterOptions: {
      // ESLint 8 behaviour: a stale `eslint-disable` is not itself a problem.
      reportUnusedDisableDirectives: 'off',
    },
    rules: {
      ...COMPILER_RULES_OFF,
      'react-hooks/exhaustive-deps': 'warn',
      '@next/next/no-img-element': 'warn',
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-non-null-assertion': 'warn',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' },
      ],
      '@typescript-eslint/ban-ts-comment': 'warn',
      '@typescript-eslint/no-empty-object-type': 'warn',
      '@typescript-eslint/no-require-imports': 'warn',
    },
  },
  // Carried over from .eslintignore, plus the defaults eslint-config-next sets
  // for generated output (build artifacts, next-env.d.ts).
  globalIgnores([
    'node_modules/**',
    '.next/**',
    '.next-*/**',
    'out/**',
    'build/**',
    'archive/**',
    'replica/**',
    'landingPAGE/**',
    'demo-data/**',
    'data/**',
    'public/content-media/**',
    'coverage/**',
    'next-env.d.ts',
    '**/*.d.ts',
  ]),
]);

export default eslintConfig;
