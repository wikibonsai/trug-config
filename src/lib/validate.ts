import type { TrugConfig, FormatConfig } from './types';

export interface CheckMessage {
  rule: string;
  message: string;
}

export interface CheckResult {
  errors: CheckMessage[];
  warnings: CheckMessage[];
}

export interface CheckOpts {
  skip?: string[];
}

// relData is a loose shape — we only need types[].name
interface RelDataLike {
  types?: { name: string }[];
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

// 'kabob-case' = deprecated misspelling, accepted as a 'kebab-case' alias
const VALID_CASE: string[] = ['Title Case', 'lower case', 'kebab-case', 'kabob-case', 'snake_case'];
const VALID_HEADER: string[] = ['html-id', 'Markdown Text'];
const VALID_INDENT_KIND: string[] = ['space', 'tab'];
const VALID_MKDN_BULLET: string[] = ['dash', 'asterisk', 'plus', 'none'];
const VALID_ATTRS: string[] = ['caml', 'yaml'];

/**
 * Warn if deprecated `lint` key exists.
 */
export function validateDeprecatedKeys(config: TrugConfig): CheckResult {
  const result: CheckResult = empty();
  if (config.lint !== undefined) {
    result.warnings.push({
      rule: 'deprecated-lint',
      message: '[lint] is deprecated — rename to [format]',
    });
  }
  return result;
}

/**
 * Validate format values are within allowed enums.
 * Only checks fields that are present.
 */
export function validateFormatValues(config: TrugConfig): CheckResult {
  const result: CheckResult = empty();
  const fmt: FormatConfig | undefined = config.format;
  if (!fmt) return result;

  if (fmt.case_title !== undefined && !VALID_CASE.includes(fmt.case_title)) {
    result.errors.push({
      rule: 'format-case-title',
      message: `case_title "${fmt.case_title}" must be one of: ${VALID_CASE.join(', ')}`,
    });
  }
  if (fmt.case_file !== undefined && !VALID_CASE.includes(fmt.case_file)) {
    result.errors.push({
      rule: 'format-case-file',
      message: `case_file "${fmt.case_file}" must be one of: ${VALID_CASE.join(', ')}`,
    });
  }
  if (fmt.header !== undefined && !VALID_HEADER.includes(fmt.header)) {
    result.errors.push({
      rule: 'format-header',
      message: `header "${fmt.header}" must be one of: ${VALID_HEADER.join(', ')}`,
    });
  }
  if (fmt.indent_kind !== undefined && !VALID_INDENT_KIND.includes(fmt.indent_kind)) {
    result.errors.push({
      rule: 'format-indent-kind',
      message: `indent_kind "${fmt.indent_kind}" must be one of: ${VALID_INDENT_KIND.join(', ')}`,
    });
  }
  if (fmt.indent_size !== undefined && (!Number.isInteger(fmt.indent_size) || fmt.indent_size <= 0)) {
    result.errors.push({
      rule: 'format-indent-size',
      message: `indent_size must be a positive integer, got ${fmt.indent_size}`,
    });
  }
  if (fmt.mkdn_bullet !== undefined && !VALID_MKDN_BULLET.includes(fmt.mkdn_bullet)) {
    result.errors.push({
      rule: 'format-mkdn-bullet',
      message: `mkdn_bullet "${fmt.mkdn_bullet}" must be one of: ${VALID_MKDN_BULLET.join(', ')}`,
    });
  }
  if (fmt.attrs !== undefined && !VALID_ATTRS.includes(fmt.attrs)) {
    result.errors.push({
      rule: 'format-attrs',
      message: `attrs "${fmt.attrs}" must be one of: ${VALID_ATTRS.join(', ')}`,
    });
  }

  return result;
}

/**
 * Check that sync target values in config reference actual type names in relData.
 */
export function validateStructTargets(config: TrugConfig, relData?: RelDataLike): CheckResult {
  const result: CheckResult = empty();
  if (!relData) return result;

  const typeNames: Set<string> = new Set((relData.types ?? []).map((t) => t.name));

  const parentSync: string | undefined = config.rel?.kind?.fam?.parent?.sync;
  if (parentSync && !typeNames.has(parentSync)) {
    result.warnings.push({
      rule: 'sync-target-missing',
      message: `rel.kind.fam.parent.sync "${parentSync}" is not a known reltype`,
    });
  }

  const childSync: string | undefined = config.rel?.kind?.fam?.child?.sync;
  if (childSync && !typeNames.has(childSync)) {
    result.warnings.push({
      rule: 'sync-target-missing',
      message: `rel.kind.fam.child.sync "${childSync}" is not a known reltype`,
    });
  }

  const refSyncs: string[] | undefined = config.rel?.kind?.ref?.sync;
  if (refSyncs) {
    for (const s of refSyncs) {
      if (!typeNames.has(s)) {
        result.warnings.push({
          rule: 'sync-target-missing',
          message: `rel.kind.ref.sync "${s}" is not a known reltype`,
        });
      }
    }
  }

  return result;
}

/**
 * Runs all sub-validators.
 */
export function check(
  config: TrugConfig,
  relData?: RelDataLike,
  opts?: CheckOpts,
): CheckResult {
  const skip: Set<string> = new Set(opts?.skip ?? []);
  const results: CheckResult[] = [];

  if (!skip.has('deprecated-keys')) results.push(validateDeprecatedKeys(config));
  if (!skip.has('format-values'))   results.push(validateFormatValues(config));
  if (!skip.has('sync-targets'))    results.push(validateStructTargets(config, relData));

  return results.length ? merge(...results) : empty();
}
