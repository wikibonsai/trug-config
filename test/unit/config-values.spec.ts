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


function assertValid(config: TrugConfig, label: string): void {
  const result: CheckResult = validateFormatValues(config);
  const got: string = result.errors.map((e: { message: string }): string => e.message).join('; ');
  assert.strictEqual(result.errors.length, 0, `${label}: expected valid, got: ${got}`);
}

function assertRejected(config: TrugConfig, rule: string, label: string): void {
  const result: CheckResult = validateFormatValues(config);
  assert.strictEqual(result.errors.length, 1, `${label}: expected one error`);
  assert.strictEqual(result.errors[0].rule, rule);
}

describe('config-values (every enum field × its full option set)', () => {

  describe('[lint] case_file / case_header (the full twine Case union + the kabob alias)', () => {

    // config accepts the canonical display set PLUS the deprecated 'kabob-case' alias
    const acceptedCases: string[] = [...twine.CASES, 'kabob-case'];

    it("the Case union includes 'none' (the no-vault-wide-rule option)", () => {
      assert.ok(twine.CASES.includes('none'));
    });

    for (const c of acceptedCases) {
      it(`case_file = "${c}" validates`, () => {
        assertValid({ lint: { case_file: c as twine.Case } }, 'case_file');
      });

      it(`case_header = "${c}" validates`, () => {
        assertValid({ lint: { case_header: c as twine.Case } }, 'case_header');
      });
    }

    it('an out-of-set case_file is rejected (lint-case-file)', () => {
      const config: TrugConfig = { lint: { case_file: 'sPoNgEcAsE' as twine.Case } };
      assertRejected(config, 'lint-case-file', 'case_file');
    });

    it('an out-of-set case_header is rejected (lint-case-header)', () => {
      const config: TrugConfig = { lint: { case_header: 'sPoNgEcAsE' as twine.Case } };
      assertRejected(config, 'lint-case-header', 'case_header');
    });

  });

  describe('[lint] mkdn_bullet / indent_kind', () => {

    for (const b of MKDN_BULLETS) {
      it(`mkdn_bullet = "${b}" validates`, () => {
        assertValid({ lint: { mkdn_bullet: b } }, 'mkdn_bullet');
      });
    }
    it('an out-of-set mkdn_bullet is rejected (lint-mkdn-bullet)', () => {
      assertRejected({ lint: { mkdn_bullet: 'arrow' as any } }, 'lint-mkdn-bullet', 'mkdn_bullet');
    });

    for (const k of INDENT_KINDS) {
      it(`indent_kind = "${k}" validates`, () => {
        assertValid({ lint: { indent_kind: k } }, 'indent_kind');
      });
    }
    it('an out-of-set indent_kind is rejected (lint-indent-kind)', () => {
      assertRejected({ lint: { indent_kind: 'emoji' as any } }, 'lint-indent-kind', 'indent_kind');
    });

  });

  describe('[lint] indent_size / col_width (positive integers)', () => {

    for (const n of [1, 2, 4, 8]) {
      it(`indent_size = ${n} validates`, () => {
        assertValid({ lint: { indent_size: n } }, 'indent_size');
      });
    }
    for (const n of [0, -1, 1.5]) {
      it(`indent_size = ${n} is rejected (lint-indent-size)`, () => {
        assertRejected({ lint: { indent_size: n } }, 'lint-indent-size', 'indent_size');
      });
    }

    for (const n of [1, 80, 120]) {
      it(`col_width = ${n} validates`, () => {
        assertValid({ lint: { col_width: n } }, 'col_width');
      });
    }
    for (const n of [0, -5, 79.5]) {
      it(`col_width = ${n} is rejected (lint-col-width)`, () => {
        assertRejected({ lint: { col_width: n } }, 'lint-col-width', 'col_width');
      });
    }

  });

  describe('[attr] engine + [attr.caml] space / list', () => {

    for (const e of ENGINES) {
      it(`engine = "${e}" validates`, () => {
        assertValid({ attr: { engine: e } }, 'engine');
      });
    }
    it('an out-of-set engine is rejected (attr-engine)', () => {
      assertRejected({ attr: { engine: 'json' as any } }, 'attr-engine', 'engine');
    });

    for (const s of CAML_SPACES) {
      it(`caml.space = "${s}" validates`, () => {
        assertValid({ attr: { caml: { space: s } } }, 'caml.space');
      });
    }
    it('an out-of-set caml.space is rejected (attr-caml-space)', () => {
      const config: TrugConfig = { attr: { caml: { space: 'loose' as any } } };
      assertRejected(config, 'attr-caml-space', 'caml.space');
    });

    for (const l of CAML_LISTS) {
      it(`caml.list = "${l}" validates`, () => {
        assertValid({ attr: { caml: { list: l } } }, 'caml.list');
      });
    }
    it('an out-of-set caml.list is rejected (attr-caml-list)', () => {
      assertRejected({ attr: { caml: { list: 'bullets' as any } } }, 'attr-caml-list', 'caml.list');
    });

  });

  describe('[jot] target', () => {

    for (const t of JOT_TARGETS) {
      it(`target = "${t}" validates`, () => {
        assertValid({ jot: { target: t } }, 'jot.target');
      });
    }
    it('an out-of-set target is rejected (jot-target)', () => {
      assertRejected({ jot: { target: 'outbox' as any } }, 'jot-target', 'jot.target');
    });

  });

  describe('[vault] index', () => {

    for (const m of INDEX_MODES) {
      it(`index = "${m}" validates`, () => {
        assertValid({ vault: { index: m } }, 'vault.index');
      });
    }
    it('an out-of-set index is rejected (vault-index)', () => {
      assertRejected({ vault: { index: 'sqlite' as any } }, 'vault-index', 'vault.index');
    });

  });

});
