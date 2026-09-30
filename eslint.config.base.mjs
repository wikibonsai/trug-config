// @wikibonsai shared eslint base (flat config) for TypeScript libraries.
// SYNCED from soil-deps/config by _scripts/sync-config.mjs into each repo as
// `eslint.config.base.mjs`; do NOT edit in place. A repo's own
// `eslint.config.mjs` imports this array, spreads it, and adds local `ignores`.
//
// This is the LINT surface (correctness rules). Formatting lives separately in
// eslint.config.stylistic.mjs (the `format` command), so `lint` and `format`
// stay distinct gates. This project runs no prettier.

import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default [
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-inferrable-types': 'off',
    },
  },
  // No naked types: everything on the SOURCE surface carries a statically
  // declared type. Scoped to src/ (test scaffolding, e.g. mocha `it(() => ...)`
  // callbacks, does not need return-type/typedef contracts).
  {
    files: ['**/src/**/*.ts'],
    rules: {
      '@typescript-eslint/explicit-function-return-type': 'error',
      '@typescript-eslint/typedef': ['error', {
        variableDeclaration: true,
        parameter: true,
        propertyDeclaration: true,
        memberVariableDeclaration: true,
      }],
    },
  },
  // A package's public API is an explicit contract in index.ts, so no `export *`.
  // Rationale in wikibonsai/CONTRIBUTING.md § exports.
  {
    files: ['**/src/index.ts'],
    rules: {
      'no-restricted-syntax': ['error', {
        selector: 'ExportAllDeclaration',
        message: 'No `export *` in index.ts. Re-export named symbols explicitly (see CONTRIBUTING.md § exports).',
      }],
    },
  },
];
