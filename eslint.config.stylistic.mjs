// @wikibonsai shared eslint stylistic config (formatting only).
// The single source of formatting rules, kept SEPARATE from the lint base so
// `format` reports formatting fixes only, distinct from lint rules. Used
// standalone as the format config: `eslint --config eslint.config.stylistic.mjs`
// for a read-only formatting report, or with `--fix` to apply. Minimal set,
// NO line-length wrapping. SYNCED into each repo as `eslint.config.stylistic.mjs`.

import stylistic from '@stylistic/eslint-plugin';
import tseslint from 'typescript-eslint';

export default [
  {
    files: ['**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}'],
    languageOptions: { parser: tseslint.parser },
    // formatting only: directive hygiene is the lint config's job, not this one.
    linterOptions: { reportUnusedDisableDirectives: 'off' },
    // register (but do not enable) the tseslint plugin so inline
    // `eslint-disable @typescript-eslint/...` directives resolve rather than
    // erroring as unknown rules; only @stylistic rules run here.
    plugins: { '@stylistic': stylistic, '@typescript-eslint': tseslint.plugin },
    rules: {
      '@stylistic/indent': ['error', 2, { SwitchCase: 1 }],
      '@stylistic/quotes': ['error', 'single', { avoidEscape: true }],
      '@stylistic/semi': ['error', 'always'],
      '@stylistic/comma-dangle': ['error', 'always-multiline'],
      '@stylistic/eol-last': ['error', 'always'],
      '@stylistic/no-trailing-spaces': 'error',
      '@stylistic/no-multiple-empty-lines': ['error', { max: 2, maxEOF: 1 }],
    },
  },
];
