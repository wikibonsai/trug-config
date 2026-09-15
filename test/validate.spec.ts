import assert from 'node:assert/strict';

import {
  check,
  validateDeprecatedKeys,
  validateFormatValues,
  validateStructTargets,
} from '../src/index';

import type { CheckResult, TrugConfig } from '../src/index';


describe('trug validate', () => {

  describe('validateDeprecatedKeys', () => {

    it('warns when lint key present', () => {
      const config: TrugConfig = {
        lint: { case_title: 'Title Case' },
      };
      const result: CheckResult = validateDeprecatedKeys(config);
      assert.strictEqual(result.warnings.length, 1);
      assert.strictEqual(result.warnings[0].rule, 'deprecated-lint');
    });

    it('no warning without lint', () => {
      const config: TrugConfig = {
        format: { case_title: 'Title Case' },
      };
      const result: CheckResult = validateDeprecatedKeys(config);
      assert.strictEqual(result.warnings.length, 0);
    });

    // moved-out sections: parsed for compat, but warn with a pointer to the new home

    it('warns when [auth] present (unconsumed — dropped until something reads it)', () => {
      const config: TrugConfig = { auth: { mode: 'user' } };
      const result: CheckResult = validateDeprecatedKeys(config);
      assert.strictEqual(result.warnings.length, 1);
      assert.strictEqual(result.warnings[0].rule, 'deprecated-auth');
    });

    it('warns when [rel] present (sync vocab lives on t.attr.toml rows)', () => {
      const config: TrugConfig = {
        rel: { kind: { fam: { parent: { sync: 'hypernym' } } } },
      };
      const result: CheckResult = validateDeprecatedKeys(config);
      assert.strictEqual(result.warnings.length, 1);
      assert.strictEqual(result.warnings[0].rule, 'deprecated-rel');
      assert.ok(result.warnings[0].message.includes('t.attr.toml'));
    });

    it('warns when [attr] present (attr behavior declared on t.attr.toml rows)', () => {
      const config: TrugConfig = { attr: { id: { alphabet: '', size: 21 } } };
      const result: CheckResult = validateDeprecatedKeys(config);
      assert.strictEqual(result.warnings.length, 1);
      assert.strictEqual(result.warnings[0].rule, 'deprecated-attr');
      assert.ok(result.warnings[0].message.includes('t.attr.toml'));
    });

    it('warns when [doc.state] / [doc.phase] present (presentation = theming)', () => {
      const config: TrugConfig = {
        doc: {
          state: { zombie: { icon: '🧟' } },
          phase: { orphan: { color: '' } },
        },
      };
      const result: CheckResult = validateDeprecatedKeys(config);
      assert.strictEqual(result.warnings.length, 2);
      const rules: string[] = result.warnings.map((w) => w.rule);
      assert.ok(rules.includes('deprecated-doc-state'));
      assert.ok(rules.includes('deprecated-doc-phase'));
    });

    it('does NOT warn on [doc.kind] (still consumed app-side; repoint pending)', () => {
      const config: TrugConfig = {
        doc: { kind: { template: { path: '/template/', prefix: 't.' } } },
      };
      const result: CheckResult = validateDeprecatedKeys(config);
      assert.strictEqual(result.warnings.length, 0);
    });
  });

  describe('validateFormatValues', () => {

    it('valid values — no errors', () => {
      const config: TrugConfig = {
        format: {
          case_title: 'Title Case',
          case_file: 'kebab-case',
          indent_kind: 'space',
          indent_size: 2,
          mkdn_bullet: 'dash',
          attrs: 'caml',
        },
      };
      const result: CheckResult = validateFormatValues(config);
      assert.strictEqual(result.errors.length, 0);
    });

    it("legacy 'kabob-case' misspelling still validates (kebab-case alias)", () => {
      const config: TrugConfig = {
        format: { case_file: 'kabob-case' },
      };
      const result: CheckResult = validateFormatValues(config);
      assert.strictEqual(result.errors.length, 0);
    });

    it('invalid case_title', () => {
      const config: TrugConfig = {
        format: { case_title: 'YELLING CASE' as any },
      };
      const result: CheckResult = validateFormatValues(config);
      assert.strictEqual(result.errors.length, 1);
      assert.strictEqual(result.errors[0].rule, 'format-case-title');
    });

    it('invalid case_file', () => {
      const config: TrugConfig = {
        format: { case_file: 'nope' as any },
      };
      const result: CheckResult = validateFormatValues(config);
      assert.strictEqual(result.errors.length, 1);
      assert.strictEqual(result.errors[0].rule, 'format-case-file');
    });

    it('invalid indent_kind', () => {
      const config: TrugConfig = {
        format: { indent_kind: 'emoji' as any },
      };
      const result: CheckResult = validateFormatValues(config);
      assert.strictEqual(result.errors.length, 1);
      assert.strictEqual(result.errors[0].rule, 'format-indent-kind');
    });

    it('invalid indent_size', () => {
      const config: TrugConfig = {
        format: { indent_size: -1 },
      };
      const result: CheckResult = validateFormatValues(config);
      assert.strictEqual(result.errors.length, 1);
      assert.strictEqual(result.errors[0].rule, 'format-indent-size');
    });

    it('invalid mkdn_bullet', () => {
      const config: TrugConfig = {
        format: { mkdn_bullet: 'arrow' as any },
      };
      const result: CheckResult = validateFormatValues(config);
      assert.strictEqual(result.errors.length, 1);
      assert.strictEqual(result.errors[0].rule, 'format-mkdn-bullet');
    });

    it('invalid attrs', () => {
      const config: TrugConfig = {
        format: { attrs: 'json' as any },
      };
      const result: CheckResult = validateFormatValues(config);
      assert.strictEqual(result.errors.length, 1);
      assert.strictEqual(result.errors[0].rule, 'format-attrs');
    });

    it('only checks present fields', () => {
      const config: TrugConfig = {
        format: { case_title: 'Title Case' },
      };
      const result: CheckResult = validateFormatValues(config);
      assert.strictEqual(result.errors.length, 0);
    });

    it('no format section — no errors', () => {
      const config: TrugConfig = {};
      const result: CheckResult = validateFormatValues(config);
      assert.strictEqual(result.errors.length, 0);
    });
  });

  describe('validateStructTargets', () => {

    it('valid targets', () => {
      const config: TrugConfig = {
        rel: {
          kind: {
            fam: {
              parent: { sync: 'hypernym' },
              child: { sync: 'hyponym' },
            },
            ref: { sync: ['synonym'] },
          },
        },
      };
      const relData: { types: { name: string }[] } = {
        types: [
          { name: 'hypernym' },
          { name: 'hyponym' },
          { name: 'synonym' },
        ],
      };
      const result: CheckResult = validateStructTargets(config, relData);
      assert.strictEqual(result.warnings.length, 0);
    });

    it('missing target warns', () => {
      const config: TrugConfig = {
        rel: {
          kind: {
            fam: {
              parent: { sync: 'nonexistent' },
            },
          },
        },
      };
      const relData: { types: { name: string }[] } = { types: [{ name: 'hypernym' }] };
      const result: CheckResult = validateStructTargets(config, relData);
      assert.strictEqual(result.warnings.length, 1);
      assert.strictEqual(result.warnings[0].rule, 'sync-target-missing');
      assert.ok(result.warnings[0].message.includes('nonexistent'));
    });

    it('child sync missing warns', () => {
      const config: TrugConfig = {
        rel: {
          kind: {
            fam: {
              child: { sync: 'missing-child' },
            },
          },
        },
      };
      const relData: { types: { name: string }[] } = { types: [{ name: 'hypernym' }] };
      const result: CheckResult = validateStructTargets(config, relData);
      assert.strictEqual(result.warnings.length, 1);
      assert.strictEqual(result.warnings[0].rule, 'sync-target-missing');
      assert.ok(result.warnings[0].message.includes('missing-child'));
    });

    it('ref sync item missing warns', () => {
      const config: TrugConfig = {
        rel: {
          kind: {
            ref: { sync: ['synonym', 'bogus'] },
          },
        },
      };
      const relData: { types: { name: string }[] } = { types: [{ name: 'synonym' }] };
      const result: CheckResult = validateStructTargets(config, relData);
      assert.strictEqual(result.warnings.length, 1);
      assert.strictEqual(result.warnings[0].rule, 'sync-target-missing');
      assert.ok(result.warnings[0].message.includes('bogus'));
    });

    it('no relData — skip silently', () => {
      const config: TrugConfig = {
        rel: {
          kind: {
            fam: { parent: { sync: 'hypernym' } },
          },
        },
      };
      const result: CheckResult = validateStructTargets(config);
      assert.strictEqual(result.warnings.length, 0);
    });
  });

  describe('check (combined)', () => {

    it('combines results from all validators', () => {
      const config: TrugConfig = {
        lint: { case_title: 'Title Case' },
        format: { case_title: 'INVALID' as any },
        rel: {
          kind: {
            fam: { parent: { sync: 'nope' } },
          },
        },
      };
      const relData: { types: { name: string }[] } = { types: [{ name: 'hypernym' }] };
      const result: CheckResult = check(config, relData);
      assert.ok(result.warnings.length >= 2);  // deprecated-lint + sync-target-missing
      assert.ok(result.errors.length >= 1);     // format-case-title
    });

    it('skip option works', () => {
      const config: TrugConfig = {
        lint: { case_title: 'Title Case' },
      };
      const result: CheckResult = check(config, undefined, { skip: ['deprecated-keys'] });
      assert.strictEqual(result.warnings.length, 0);
    });

    it('empty config — no issues', () => {
      const result: CheckResult = check({});
      assert.strictEqual(result.errors.length, 0);
      assert.strictEqual(result.warnings.length, 0);
    });
  });
});
