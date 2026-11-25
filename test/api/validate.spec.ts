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
      config: TrugConfig;
      rules: string[];
    }

    const testFormatValues = (params: FormatCase) => (): void => {
      const result: CheckResult = validateFormatValues(params.config);
      assert.strictEqual(result.errors.length, params.rules.length);
      params.rules.forEach((rule: string, i: number) => {
        assert.strictEqual(result.errors[i].rule, rule);
      });
    };

    // valid
    it('valid values; no errors', testFormatValues({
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
    }));

    it('engine "yaml" is valid (the alternate engine really is accepted)', testFormatValues({
      config: { attr: { engine: 'yaml' } },
      rules: [],
    }));

    it("'kabob-case' still validates (kebab-case alias)", testFormatValues({
      config: { lint: { case_file: 'kabob-case' } },
      rules: [],
    }));

    // invalid [lint]
    it('invalid case_file', testFormatValues({
      config: { lint: { case_file: 'nope' as any } },
      rules: ['lint-case-file'],
    }));

    it('invalid case_header', testFormatValues({
      config: { lint: { case_header: 'nope' as any } },
      rules: ['lint-case-header'],
    }));

    it('invalid indent_kind', testFormatValues({
      config: { lint: { indent_kind: 'emoji' as any } },
      rules: ['lint-indent-kind'],
    }));

    it('invalid indent_size', testFormatValues({
      config: { lint: { indent_size: -1 } },
      rules: ['lint-indent-size'],
    }));

    it('invalid col_width', testFormatValues({
      config: { lint: { col_width: 0 } },
      rules: ['lint-col-width'],
    }));

    it('invalid mkdn_bullet', testFormatValues({
      config: { lint: { mkdn_bullet: 'arrow' as any } },
      rules: ['lint-mkdn-bullet'],
    }));

    // invalid [attr]
    it('invalid attr.engine', testFormatValues({
      config: { attr: { engine: 'json' as any } },
      rules: ['attr-engine'],
    }));

    it('invalid attr.caml.space', testFormatValues({
      config: { attr: { caml: { space: 'loose' as any } } },
      rules: ['attr-caml-space'],
    }));

    it('invalid attr.caml.list', testFormatValues({
      config: { attr: { caml: { list: 'bullets' as any } } },
      rules: ['attr-caml-list'],
    }));

    // absent fields are not checked
    it('only checks present fields', testFormatValues({
      config: { lint: { case_file: 'kebab-case' } },
      rules: [],
    }));

    it('no lint/attr section; no errors', testFormatValues({
      config: {},
      rules: [],
    }));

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
