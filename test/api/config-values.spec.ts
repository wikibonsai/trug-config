/**
 * The config-value matrix: every enum-valued config field, each canonical option
 * accepted and an out-of-set value rejected (by its rule id). The option lists are
 * imported from the schema source (types.ts consts; twine's CASES for case_*), so a
 * value added there is covered here automatically.
 */
import assert from 'node:assert/strict';

import * as twine from '@wikibonsai/twine-utils';

import {
  validateFormatValues,
  ENGINES,
  CAML_SPACES,
  CAML_LISTS,
  MKDN_BULLETS,
  INDENT_KINDS,
  JOT_TARGETS,
  INDEX_MODES,
} from '../../src/index';

import type { CheckResult, TrugConfig } from '../../src/index';


interface ValidCase {
  config: TrugConfig;
  label: string;
}

interface RejectedCase {
  config: TrugConfig;
  rule: string;
  label: string;
}

const testValid = (params: ValidCase) => (): void => {
  const result: CheckResult = validateFormatValues(params.config);
  const got: string = result.errors.map((e: { message: string }): string => e.message).join('; ');
  assert.strictEqual(result.errors.length, 0, `${params.label}: expected valid, got: ${got}`);
};

const testRejected = (params: RejectedCase) => (): void => {
  const result: CheckResult = validateFormatValues(params.config);
  assert.strictEqual(result.errors.length, 1, `${params.label}: expected one error`);
  assert.strictEqual(result.errors[0].rule, params.rule);
};

describe('config-values (every enum field × its full option set)', () => {

  describe('[lint] case_file / case_header (the full twine Case union + the kabob alias)', () => {

    it("the Case union includes 'none' (the no-vault-wide-rule option)", () => {
      assert.ok(twine.CASES.includes('none'));
    });

    for (const c of twine.CASES) {
      it(`case_file = "${c}" validates`, testValid({
        config: { lint: { case_file: c } },
        label: 'case_file',
      }));

      it(`case_header = "${c}" validates`, testValid({
        config: { lint: { case_header: c } },
        label: 'case_header',
      }));
    }

    // the alias is accepted on input, outside the display set
    it('case_file = "kabob-case" validates', testValid({
      config: { lint: { case_file: 'kabob-case' } },
      label: 'case_file',
    }));

    it('case_header = "kabob-case" validates', testValid({
      config: { lint: { case_header: 'kabob-case' } },
      label: 'case_header',
    }));

    it('an out-of-set case_file is rejected (lint-case-file)', testRejected({
      config: { lint: { case_file: 'sPoNgEcAsE' as twine.Case } },
      rule: 'lint-case-file',
      label: 'case_file',
    }));

    it('an out-of-set case_header is rejected (lint-case-header)', testRejected({
      config: { lint: { case_header: 'sPoNgEcAsE' as twine.Case } },
      rule: 'lint-case-header',
      label: 'case_header',
    }));

  });

  describe('[lint] mkdn_bullet / indent_kind', () => {

    for (const b of MKDN_BULLETS) {
      it(`mkdn_bullet = "${b}" validates`, testValid({
        config: { lint: { mkdn_bullet: b } },
        label: 'mkdn_bullet',
      }));
    }
    it('an out-of-set mkdn_bullet is rejected (lint-mkdn-bullet)', testRejected({
      config: { lint: { mkdn_bullet: 'arrow' as any } },
      rule: 'lint-mkdn-bullet',
      label: 'mkdn_bullet',
    }));

    for (const k of INDENT_KINDS) {
      it(`indent_kind = "${k}" validates`, testValid({
        config: { lint: { indent_kind: k } },
        label: 'indent_kind',
      }));
    }
    it('an out-of-set indent_kind is rejected (lint-indent-kind)', testRejected({
      config: { lint: { indent_kind: 'emoji' as any } },
      rule: 'lint-indent-kind',
      label: 'indent_kind',
    }));

  });

  describe('[lint] indent_size / col_width (positive integers)', () => {

    it('indent_size = 1 validates', testValid({
      config: { lint: { indent_size: 1 } },
      label: 'indent_size',
    }));

    it('indent_size = 2 validates', testValid({
      config: { lint: { indent_size: 2 } },
      label: 'indent_size',
    }));

    it('indent_size = 4 validates', testValid({
      config: { lint: { indent_size: 4 } },
      label: 'indent_size',
    }));

    it('indent_size = 8 validates', testValid({
      config: { lint: { indent_size: 8 } },
      label: 'indent_size',
    }));

    it('indent_size = 0 is rejected (lint-indent-size)', testRejected({
      config: { lint: { indent_size: 0 } },
      rule: 'lint-indent-size',
      label: 'indent_size',
    }));

    it('indent_size = -1 is rejected (lint-indent-size)', testRejected({
      config: { lint: { indent_size: -1 } },
      rule: 'lint-indent-size',
      label: 'indent_size',
    }));

    it('indent_size = 1.5 is rejected (lint-indent-size)', testRejected({
      config: { lint: { indent_size: 1.5 } },
      rule: 'lint-indent-size',
      label: 'indent_size',
    }));

    it('col_width = 1 validates', testValid({
      config: { lint: { col_width: 1 } },
      label: 'col_width',
    }));

    it('col_width = 80 validates', testValid({
      config: { lint: { col_width: 80 } },
      label: 'col_width',
    }));

    it('col_width = 120 validates', testValid({
      config: { lint: { col_width: 120 } },
      label: 'col_width',
    }));

    it('col_width = 0 is rejected (lint-col-width)', testRejected({
      config: { lint: { col_width: 0 } },
      rule: 'lint-col-width',
      label: 'col_width',
    }));

    it('col_width = -5 is rejected (lint-col-width)', testRejected({
      config: { lint: { col_width: -5 } },
      rule: 'lint-col-width',
      label: 'col_width',
    }));

    it('col_width = 79.5 is rejected (lint-col-width)', testRejected({
      config: { lint: { col_width: 79.5 } },
      rule: 'lint-col-width',
      label: 'col_width',
    }));

  });

  describe('[attr] engine + [attr.caml] space / list', () => {

    for (const e of ENGINES) {
      it(`engine = "${e}" validates`, testValid({
        config: { attr: { engine: e } },
        label: 'engine',
      }));
    }
    it('an out-of-set engine is rejected (attr-engine)', testRejected({
      config: { attr: { engine: 'json' as any } },
      rule: 'attr-engine',
      label: 'engine',
    }));

    for (const s of CAML_SPACES) {
      it(`caml.space = "${s}" validates`, testValid({
        config: { attr: { caml: { space: s } } },
        label: 'caml.space',
      }));
    }
    it('an out-of-set caml.space is rejected (attr-caml-space)', testRejected({
      config: { attr: { caml: { space: 'loose' as any } } },
      rule: 'attr-caml-space',
      label: 'caml.space',
    }));

    for (const l of CAML_LISTS) {
      it(`caml.list = "${l}" validates`, testValid({
        config: { attr: { caml: { list: l } } },
        label: 'caml.list',
      }));
    }
    it('an out-of-set caml.list is rejected (attr-caml-list)', testRejected({
      config: { attr: { caml: { list: 'bullets' as any } } },
      rule: 'attr-caml-list',
      label: 'caml.list',
    }));

  });

  describe('[jot] target', () => {

    for (const t of JOT_TARGETS) {
      it(`target = "${t}" validates`, testValid({
        config: { jot: { target: t } },
        label: 'jot.target',
      }));
    }
    it('an out-of-set target is rejected (jot-target)', testRejected({
      config: { jot: { target: 'outbox' as any } },
      rule: 'jot-target',
      label: 'jot.target',
    }));

  });

  describe('[vault] index', () => {

    for (const m of INDEX_MODES) {
      it(`index = "${m}" validates`, testValid({
        config: { vault: { index: m } },
        label: 'vault.index',
      }));
    }
    it('an out-of-set index is rejected (vault-index)', testRejected({
      config: { vault: { index: 'sqlite' as any } },
      rule: 'vault-index',
      label: 'vault.index',
    }));

  });

});
