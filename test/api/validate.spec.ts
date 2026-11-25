import assert from 'node:assert/strict';

import {
  check,
  validateFormatValues,
} from '../../src/index';

import type { CheckResult, TrugConfig } from '../../src/index';


describe('validate', () => {

  describe('validateFormatValues ([lint] + [attr])', () => {

    // `rules` lists the expected error rules in order; [] means the config validates clean
    interface FormatCase {
      descr: string;
      config: TrugConfig;
      rules: string[];
    }

    const cases: FormatCase[] = [
      // valid
      {
        descr: 'valid values; no errors',
        config: {
          lint: {
            case_file: 'kebab-case',
            case_header: 'kebab-case',
            indent_kind: 'space',
            indent_size: 2,
            col_width: 80,
            mkdn_bullet: 'dash',
          },
          attr: { engine: 'caml', caml: { space: 'pretty' } },
        },
        rules: [],
      },
      {
        descr: 'engine "yaml" is valid (the alternate engine really is accepted)',
        config: { attr: { engine: 'yaml' } },
        rules: [],
      },
      {
        descr: "'kabob-case' still validates (kebab-case alias)",
        config: { lint: { case_file: 'kabob-case' } },
        rules: [],
      },
      // invalid [lint]
      {
        descr: 'invalid case_file',
        config: { lint: { case_file: 'nope' as any } },
        rules: ['lint-case-file'],
      },
      {
        descr: 'invalid case_header',
        config: { lint: { case_header: 'nope' as any } },
        rules: ['lint-case-header'],
      },
      {
        descr: 'invalid indent_kind',
        config: { lint: { indent_kind: 'emoji' as any } },
        rules: ['lint-indent-kind'],
      },
      {
        descr: 'invalid indent_size',
        config: { lint: { indent_size: -1 } },
        rules: ['lint-indent-size'],
      },
      {
        descr: 'invalid col_width',
        config: { lint: { col_width: 0 } },
        rules: ['lint-col-width'],
      },
      {
        descr: 'invalid mkdn_bullet',
        config: { lint: { mkdn_bullet: 'arrow' as any } },
        rules: ['lint-mkdn-bullet'],
      },
      // invalid [attr]
      {
        descr: 'invalid attr.engine',
        config: { attr: { engine: 'json' as any } },
        rules: ['attr-engine'],
      },
      {
        descr: 'invalid attr.caml.space',
        config: { attr: { caml: { space: 'loose' as any } } },
        rules: ['attr-caml-space'],
      },
      {
        descr: 'invalid attr.caml.list',
        config: { attr: { caml: { list: 'bullets' as any } } },
        rules: ['attr-caml-list'],
      },
      // absent fields are not checked
      {
        descr: 'only checks present fields',
        config: { lint: { case_file: 'kebab-case' } },
        rules: [],
      },
      {
        descr: 'no lint/attr section; no errors',
        config: {},
        rules: [],
      },
    ];

    for (const cse of cases) {
      it(cse.descr, () => {
        const result: CheckResult = validateFormatValues(cse.config);
        assert.strictEqual(result.errors.length, cse.rules.length);
        cse.rules.forEach((rule: string, i: number) => {
          assert.strictEqual(result.errors[i].rule, rule);
        });
      });
    }

  });

  describe('check (combined)', () => {

    it('collects format errors', () => {
      const config: TrugConfig = {
        lint: { case_file: 'INVALID' as any, indent_size: -1 },
        attr: { engine: 'json' as any },
      };
      const result: CheckResult = check(config);
      assert.strictEqual(result.errors.length, 3);
      const rules: string[] = result.errors.map((e) => e.rule);
      assert.ok(rules.includes('lint-case-file'));
      assert.ok(rules.includes('lint-indent-size'));
      assert.ok(rules.includes('attr-engine'));
    });

    it('skip option works', () => {
      const config: TrugConfig = { lint: { case_file: 'INVALID' as any } };
      const result: CheckResult = check(config, { skip: ['format-values'] });
      assert.strictEqual(result.errors.length, 0);
    });

    it('empty config; no issues', () => {
      const result: CheckResult = check({});
      assert.strictEqual(result.errors.length, 0);
      assert.strictEqual(result.warnings.length, 0);
    });

  });

});
