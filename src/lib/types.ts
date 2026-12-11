/** config schema types + the enum option lists (the single source the unions derive from) */

// grammar consts are `as const` literals, which type them precisely; the typedef
// variableDeclaration check is redundant here (kept for params/fields elsewhere).
/* eslint @typescript-eslint/typedef: ["error", {
  "parameter": true,
  "propertyDeclaration": true,
  "memberVariableDeclaration": true
}] */
import type * as twine from '@wikibonsai/twine-utils';

// vault

/** index storage modes */
export const INDEX_MODES = ['file', 'cache', 'db'] as const;
/** one index storage mode from `INDEX_MODES` */
export type IndexMode = typeof INDEX_MODES[number];

/**
 * vault identity + scope as gitignore patterns: `exclude` drops a match, `include` re-admits what
 * `exclude` would drop; a missing `exclude` reads the default list, a set one replaces it
 */
export interface VaultConfig {
  name?: string;
  include?: string[];
  exclude?: string[];
  index?: IndexMode;
}

// jot

/** where an untargeted jot lands: the `inbox` catch-all file, or today's daily note */
export const JOT_TARGETS = ['inbox', 'daily-note'] as const;
/** one jot target from `JOT_TARGETS` */
export type JotTarget = typeof JOT_TARGETS[number];

/**
 * quick-capture, config `[jot]`: a jot appends one `<bullet> <prefix> <text>` line to a target
 * note, or to the catch-all `target` picks when no `<name>` resolves (`inbox` or `daily-note`)
 */
export interface JotConfig {
  target?: JotTarget;  // catch-all destination: 'inbox' (default) | 'daily-note'
  inbox?: string;      // catch-all landing note base-name; default '_jot'
  prefix?: string;     // marker prepended after the bullet; default '' (none)
  bullet?: boolean;    // lead with the [lint].mkdn_bullet char; default true
  pad?: boolean;       // pad a blank line above the jotted line; default true
}

// knowtree

/**
 * the knowtree hierarchy's config: its `root` index file and an include/exclude filter over the
 * index files that build the tree (like VaultConfig's, for the hierarchy); the consumer applies it
 */
export interface KnowtreeConfig {
  root?: string;
  include?: string[];
  exclude?: string[];
  /**
   * `[knowtree.roles]`: which doctype plays each tree role: branch (the index files that
   * seed the tree) and leaf (terminal entries). Values are doctype NAMES; defaults index/entry
   */
  roles?: { branch?: string; leaf?: string };
}

// attr (serialization)

// The enum option lists are the single source: the union types derive from them and
// validate.ts checks against them.

/** which engine (CAML or YAML frontmatter) is authoritative for a vault's attrs */
export const ENGINES = ['caml', 'yaml'] as const;
/** one attr engine from `ENGINES` */
export type AttrEngine = typeof ENGINES[number];

/** CAML whitespace style */
export const CAML_SPACES = ['pretty', 'pad', 'none'] as const;
/** one CAML whitespace style from `CAML_SPACES` */
export type CamlSpace = typeof CAML_SPACES[number];

/** CAML list rendering style: markdown bullet list vs inline comma-separated */
export const CAML_LISTS = ['mkdn', 'comma'] as const;
/** one CAML list style from `CAML_LISTS` */
export type CamlList = typeof CAML_LISTS[number];

/** CAML line style, config `[attr.caml]`: the colon prefix + whitespace + list style */
export interface CamlConfig {
  prefix?: boolean;
  space?: CamlSpace;
  list?: CamlList;
}

/**
 * attribute serialization, config `[attr]`: the authoritative engine, and the `[attr.caml]`
 * style sub-table, which has no meaning under yaml
 */
export interface AttrConfig {
  engine?: AttrEngine;
  caml?: CamlConfig;
}

/**
 * the slice of config a parser needs: which attr engine is authoritative, from
 * getAttrEngine(config); absent, parsers default to 'caml'
 */
export interface ParseOpts {
  attrEngine?: AttrEngine;  // default: 'caml'
}

// lint

// config's case_* fields reference the one canonical Case union in @wikibonsai/twine-utils.

/** markdown bullet flavor expected in index files ('none' = bare entries) */
export const MKDN_BULLETS = ['dash', 'asterisk', 'plus', 'none'] as const;
/** one bullet flavor from `MKDN_BULLETS` */
export type MkdnBullet = typeof MKDN_BULLETS[number];

/** indentation whitespace kind for index-file outlines */
export const INDENT_KINDS = ['space', 'tab'] as const;
/** one indent kind from `INDENT_KINDS` */
export type IndentKind = typeof INDENT_KINDS[number];

/**
 * lint rules, config `[lint]`: markdown formatting no single domain lib owns, plus quality checks;
 * `case_*` and `indent_*` also apply at write time (wikiref slugs, index-file outlines)
 */
export interface LintConfig {
  case_file?: twine.Case;
  case_header?: twine.Case;
  mkdn_bullet?: MkdnBullet;
  indent_kind?: IndentKind;
  indent_size?: number;
  col_width?: number;
  strict?: boolean;
  spell?: boolean;
  grammar?: boolean;
}

// root

/** a parsed config: its known sections, plus any other top-level tables */
export interface TrugConfig {
  vault?: VaultConfig;
  knowtree?: KnowtreeConfig;
  attr?: AttrConfig;
  lint?: LintConfig;
  jot?: JotConfig;
  [key: string]: any;
}
