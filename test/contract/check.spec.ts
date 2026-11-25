import assert from 'node:assert/strict';

import * as trug from '../../src/index';

interface CheckCase {
  config: trug.ConfigObj;
  opts?: trug.CheckOpts;
  expected: trug.CheckResult;
}

const CLEAN: trug.CheckResult = { errors: [], warnings: [] };

const CASES: string = 'UPPER CASE, Title Case, Train-Case, Macro_Case, lower case,'
                    + ' kebab-case, snake_case, camelCase, PascalCase, none, kabob-case';

describe('contract: a config is checked against the allowed values', () => {

  const testCheck = (params: CheckCase) => (): void => {
    assert.deepStrictEqual(trug.check(params.config, params.opts), params.expected);
  };

  const testBoth = (params: CheckCase) => (): void => {
    assert.deepStrictEqual(trug.check(params.config), params.expected);
    assert.deepStrictEqual(trug.validateFormatValues(params.config), params.expected);
  };

  describe('success', () => {

    it('the default config is clean', testBoth({ config: trug.DEFAULT_CONFIG, expected: CLEAN }));

    it('a config with every checked field set is clean', testBoth({
      config: {
        vault: { index: 'cache' },
        lint: {
          case_file: 'Title Case',
          case_header: 'none',
          mkdn_bullet: 'plus',
          indent_kind: 'tab',
          indent_size: 4,
          col_width: 80,
        },
        attr: { engine: 'yaml', caml: { space: 'none', list: 'comma' } },
        jot: { target: 'daily-note' },
      },
      expected: CLEAN,
    }));

  });

  describe('error', () => {

    it('vault.index', testBoth({
      config: { vault: { index: 'sqlite' } },
      expected: {
        errors: [{
          rule: 'vault-index',
          message: 'index "sqlite" must be one of: file, cache, db',
        }],
        warnings: [],
      },
    }));

    it('lint.case_file', testBoth({
      config: { lint: { case_file: 'INVALID' } },
      expected: {
        errors: [{
          rule: 'lint-case-file',
          message: `case_file "INVALID" must be one of: ${CASES}`,
        }],
        warnings: [],
      },
    }));

    it('lint.case_header', testBoth({
      config: { lint: { case_header: 'INVALID' } },
      expected: {
        errors: [{
          rule: 'lint-case-header',
          message: `case_header "INVALID" must be one of: ${CASES}`,
        }],
        warnings: [],
      },
    }));

    it('lint.mkdn_bullet', testBoth({
      config: { lint: { mkdn_bullet: 'arrow' } },
      expected: {
        errors: [{
          rule: 'lint-mkdn-bullet',
          message: 'mkdn_bullet "arrow" must be one of: dash, asterisk, plus, none',
        }],
        warnings: [],
      },
    }));

    it('lint.indent_kind', testBoth({
      config: { lint: { indent_kind: 'dots' } },
      expected: {
        errors: [{
          rule: 'lint-indent-kind',
          message: 'indent_kind "dots" must be one of: space, tab',
        }],
        warnings: [],
      },
    }));

    it('lint.indent_size', testBoth({
      config: { lint: { indent_size: 1.5 } },
      expected: {
        errors: [{
          rule: 'lint-indent-size',
          message: 'indent_size must be a positive integer, got 1.5',
        }],
        warnings: [],
      },
    }));

    it('lint.col_width', testBoth({
      config: { lint: { col_width: 0 } },
      expected: {
        errors: [{
          rule: 'lint-col-width',
          message: 'col_width must be a positive integer, got 0',
        }],
        warnings: [],
      },
    }));

    it('attr.engine', testBoth({
      config: { attr: { engine: 'json' } },
      expected: {
        errors: [{
          rule: 'attr-engine',
          message: 'engine "json" must be one of: caml, yaml',
        }],
        warnings: [],
      },
    }));

    it('attr.caml.space', testBoth({
      config: { attr: { caml: { space: 'loose' } } },
      expected: {
        errors: [{
          rule: 'attr-caml-space',
          message: 'caml.space "loose" must be one of: pretty, pad, none',
        }],
        warnings: [],
      },
    }));

    it('attr.caml.list', testBoth({
      config: { attr: { caml: { list: 'bullets' } } },
      expected: {
        errors: [{
          rule: 'attr-caml-list',
          message: 'caml.list "bullets" must be one of: mkdn, comma',
        }],
        warnings: [],
      },
    }));

    it('jot.target', testBoth({
      config: { jot: { target: 'outbox' } },
      expected: {
        errors: [{
          rule: 'jot-target',
          message: 'target "outbox" must be one of: inbox, daily-note',
        }],
        warnings: [],
      },
    }));

  });

  describe('edge', () => {

    it('an empty config is clean', testBoth({ config: {}, expected: CLEAN }));

    it('sections with no checked field are clean', testBoth({
      config: { vault: {}, lint: {}, attr: {}, jot: {} },
      expected: CLEAN,
    }));

    it('unknown sections and keys are not interpreted', testBoth({
      config: { mine: { engine: 'json' }, lint: { mine: 'x' } },
      expected: CLEAN,
    }));

    it('skipping format-values reports nothing', testCheck({
      config: { attr: { engine: 'json' } },
      opts: { skip: ['format-values'] },
      expected: CLEAN,
    }));

    it('an empty skip list skips nothing', testCheck({
      config: { attr: { engine: 'json' } },
      opts: { skip: [] },
      expected: {
        errors: [{
          rule: 'attr-engine',
          message: 'engine "json" must be one of: caml, yaml',
        }],
        warnings: [],
      },
    }));

    it('interaction: every section reports its own error', testBoth({
      config: {
        vault: { index: 'sqlite' },
        lint: { indent_kind: 'dots' },
        attr: { engine: 'json' },
        jot: { target: 'outbox' },
      },
      expected: {
        errors: [
          { rule: 'vault-index', message: 'index "sqlite" must be one of: file, cache, db' },
          { rule: 'lint-indent-kind', message: 'indent_kind "dots" must be one of: space, tab' },
          { rule: 'attr-engine', message: 'engine "json" must be one of: caml, yaml' },
          { rule: 'jot-target', message: 'target "outbox" must be one of: inbox, daily-note' },
        ],
        warnings: [],
      },
    }));

  });

});
