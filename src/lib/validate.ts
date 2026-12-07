/** config validation: enum-guarded checks over [lint]/[attr] + the check() aggregate */

import * as twine from '@wikibonsai/twine-utils';

import type { TrugConfig, LintConfig, AttrConfig, JotConfig, VaultConfig } from './types';
import {
  ENGINES,
  CAML_SPACES,
  CAML_LISTS,
  MKDN_BULLETS,
  INDENT_KINDS,
  JOT_TARGETS,
  INDEX_MODES,
} from './types';


/** one validation finding: the rule id and its message */
export interface CheckMessage {
  rule: string;
  message: string;
}

/** a validation's findings, split into errors and warnings */
export interface CheckResult {
  errors: CheckMessage[];
  warnings: CheckMessage[];
}

/** check() options: `skip` names the sub-validators to leave out */
export interface CheckOpts {
  skip?: string[];
}

function empty(): CheckResult {
  return { errors: [], warnings: [] };
}

function merge(...results: CheckResult[]): CheckResult {
  return {
    errors: results.flatMap((r) => r.errors),
    warnings: results.flatMap((r) => r.warnings),
  };
}

const VALID_INDENT_KIND: readonly string[] = INDENT_KINDS;
const VALID_MKDN_BULLET: readonly string[] = MKDN_BULLETS;
const VALID_ENGINE: readonly string[] = ENGINES;
const VALID_CAML_SPACE: readonly string[] = CAML_SPACES;
const VALID_CAML_LIST: readonly string[] = CAML_LISTS;
const VALID_JOT_TARGET: readonly string[] = JOT_TARGETS;
const VALID_INDEX_MODE: readonly string[] = INDEX_MODES;

/**
 * validate [lint] + [attr] values are within allowed enums.
 * Only checks fields that are present
 */
export function validateFormatValues(config: TrugConfig): CheckResult {
  const result: CheckResult = empty();
  const lint: LintConfig | undefined = config.lint;
  const attr: AttrConfig | undefined = config.attr;
  const vault: VaultConfig | undefined = config.vault;

  if (vault) {
    if (vault.index !== undefined && !VALID_INDEX_MODE.includes(vault.index)) {
      result.errors.push({
        rule: 'vault-index',
        message: `index "${vault.index}" must be one of: ${VALID_INDEX_MODE.join(', ')}`,
      });
    }
  }

  if (lint) {
    if (lint.case_file !== undefined && !twine.CASES.includes(lint.case_file)) {
      result.errors.push({
        rule: 'lint-case-file',
        message: `case_file "${lint.case_file}" must be one of: ${twine.CASES.join(', ')}`,
      });
    }
    if (lint.case_header !== undefined && !twine.CASES.includes(lint.case_header)) {
      result.errors.push({
        rule: 'lint-case-header',
        message: `case_header "${lint.case_header}" must be one of: ${twine.CASES.join(', ')}`,
      });
    }
    if (lint.mkdn_bullet !== undefined && !VALID_MKDN_BULLET.includes(lint.mkdn_bullet)) {
      result.errors.push({
        rule: 'lint-mkdn-bullet',
        message: `mkdn_bullet "${lint.mkdn_bullet}" must be one of: `
               + VALID_MKDN_BULLET.join(', '),
      });
    }
    if (lint.indent_kind !== undefined && !VALID_INDENT_KIND.includes(lint.indent_kind)) {
      result.errors.push({
        rule: 'lint-indent-kind',
        message: `indent_kind "${lint.indent_kind}" must be one of: `
               + VALID_INDENT_KIND.join(', '),
      });
    }
    const badIndentSize: boolean = lint.indent_size !== undefined
                                && (!Number.isInteger(lint.indent_size) || lint.indent_size <= 0);
    if (badIndentSize) {
      result.errors.push({
        rule: 'lint-indent-size',
        message: `indent_size must be a positive integer, got ${lint.indent_size}`,
      });
    }
    const badColWidth: boolean = lint.col_width !== undefined
                              && (!Number.isInteger(lint.col_width) || lint.col_width <= 0);
    if (badColWidth) {
      result.errors.push({
        rule: 'lint-col-width',
        message: `col_width must be a positive integer, got ${lint.col_width}`,
      });
    }
  }

  if (attr) {
    if (attr.engine !== undefined && !VALID_ENGINE.includes(attr.engine)) {
      result.errors.push({
        rule: 'attr-engine',
        message: `engine "${attr.engine}" must be one of: ${VALID_ENGINE.join(', ')}`,
      });
    }
    if (attr.caml?.space !== undefined && !VALID_CAML_SPACE.includes(attr.caml.space)) {
      result.errors.push({
        rule: 'attr-caml-space',
        message: `caml.space "${attr.caml.space}" must be one of: ${VALID_CAML_SPACE.join(', ')}`,
      });
    }
    if (attr.caml?.list !== undefined && !VALID_CAML_LIST.includes(attr.caml.list)) {
      result.errors.push({
        rule: 'attr-caml-list',
        message: `caml.list "${attr.caml.list}" must be one of: ${VALID_CAML_LIST.join(', ')}`,
      });
    }
  }

  const jot: JotConfig | undefined = config.jot;
  if (jot) {
    if (jot.target !== undefined && !VALID_JOT_TARGET.includes(jot.target)) {
      result.errors.push({
        rule: 'jot-target',
        message: `target "${jot.target}" must be one of: ${VALID_JOT_TARGET.join(', ')}`,
      });
    }
  }

  return result;
}

/** runs every sub-validator `opts.skip` does not name, and merges their findings */
export function check(config: TrugConfig, opts?: CheckOpts): CheckResult {
  const skip: Set<string> = new Set(opts?.skip ?? []);
  const results: CheckResult[] = [];

  if (!skip.has('format-values')) results.push(validateFormatValues(config));

  return results.length ? merge(...results) : empty();
}
