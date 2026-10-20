import assert from 'node:assert/strict';

import {
  check,
  validateFormatValues,
} from '../../src/index';

import type { CheckResult, TrugConfig } from '../../src/index';


describe('validate', () => {

  describe('validateFormatValues ([lint] + [attr])', () => {

    it('valid values; no errors', () => {
      const config: TrugConfig = {
        lint: {
          case_file: 'kebab-case',
          case_header: 'kebab-case',
          indent_kind: 'space',
          indent_size: 2,
          col_width: 80,
          mkdn_bullet: 'dash',
        },
        attr: { engine: 'caml', caml: { space: 'pretty' } },
      };
      const result: CheckResult = validateFormatValues(config);
      assert.strictEqual(result.errors.length, 0);
    });

    it('engine "yaml" is valid (the alternate engine really is accepted)', () => {
      const config: TrugConfig = { attr: { engine: 'yaml' } };
      const result: CheckResult = validateFormatValues(config);
      assert.strictEqual(result.errors.length, 0);
    });

    it("'kabob-case' still validates (kebab-case alias)", () => {
      const config: TrugConfig = { lint: { case_file: 'kabob-case' } };
      const result: CheckResult = validateFormatValues(config);
      assert.strictEqual(result.errors.length, 0);
    });

    it('invalid case_file', () => {
      const config: TrugConfig = { lint: { case_file: 'nope' as any } };
      const result: CheckResult = validateFormatValues(config);
      assert.strictEqual(result.errors.length, 1);
      assert.strictEqual(result.errors[0].rule, 'lint-case-file');
    });

    it('invalid case_header', () => {
      const config: TrugConfig = { lint: { case_header: 'nope' as any } };
      const result: CheckResult = validateFormatValues(config);
      assert.strictEqual(result.errors.length, 1);
      assert.strictEqual(result.errors[0].rule, 'lint-case-header');
    });

    it('invalid indent_kind', () => {
      const config: TrugConfig = { lint: { indent_kind: 'emoji' as any } };
      const result: CheckResult = validateFormatValues(config);
      assert.strictEqual(result.errors.length, 1);
      assert.strictEqual(result.errors[0].rule, 'lint-indent-kind');
    });

    it('invalid indent_size', () => {
      const config: TrugConfig = { lint: { indent_size: -1 } };
      const result: CheckResult = validateFormatValues(config);
      assert.strictEqual(result.errors.length, 1);
      assert.strictEqual(result.errors[0].rule, 'lint-indent-size');
    });

    it('invalid col_width', () => {
      const config: TrugConfig = { lint: { col_width: 0 } };
      const result: CheckResult = validateFormatValues(config);
      assert.strictEqual(result.errors.length, 1);
      assert.strictEqual(result.errors[0].rule, 'lint-col-width');
    });

    it('invalid mkdn_bullet', () => {
      const config: TrugConfig = { lint: { mkdn_bullet: 'arrow' as any } };
      const result: CheckResult = validateFormatValues(config);
      assert.strictEqual(result.errors.length, 1);
      assert.strictEqual(result.errors[0].rule, 'lint-mkdn-bullet');
    });

    it('invalid attr.engine', () => {
      const config: TrugConfig = { attr: { engine: 'json' as any } };
      const result: CheckResult = validateFormatValues(config);
      assert.strictEqual(result.errors.length, 1);
      assert.strictEqual(result.errors[0].rule, 'attr-engine');
    });

    it('invalid attr.caml.space', () => {
      const config: TrugConfig = { attr: { caml: { space: 'loose' as any } } };
      const result: CheckResult = validateFormatValues(config);
      assert.strictEqual(result.errors.length, 1);
      assert.strictEqual(result.errors[0].rule, 'attr-caml-space');
    });

    it('invalid attr.caml.list', () => {
      const config: TrugConfig = { attr: { caml: { list: 'bullets' as any } } };
      const result: CheckResult = validateFormatValues(config);
      assert.strictEqual(result.errors.length, 1);
      assert.strictEqual(result.errors[0].rule, 'attr-caml-list');
    });

    it('only checks present fields', () => {
      const config: TrugConfig = { lint: { case_file: 'kebab-case' } };
      const result: CheckResult = validateFormatValues(config);
      assert.strictEqual(result.errors.length, 0);
    });

    it('no lint/attr section; no errors', () => {
      const config: TrugConfig = {};
      const result: CheckResult = validateFormatValues(config);
      assert.strictEqual(result.errors.length, 0);
    });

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
