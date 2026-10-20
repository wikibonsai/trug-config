/** Config schema types + the enum option lists (the single source the unions derive from). */

// grammar consts are `as const` literals, which type them precisely; the typedef
// variableDeclaration check is redundant here (kept for params/fields elsewhere).
/* eslint @typescript-eslint/typedef: ["error", { "parameter": true, "propertyDeclaration": true, "memberVariableDeclaration": true }] */
import type * as twine from '@wikibonsai/twine-utils';

// vault

/** Index storage mode. */
export const INDEX_MODES = ['file', 'cache', 'db'] as const;
export type IndexMode = typeof INDEX_MODES[number];

/** Vault identity + membership. `include`/`exclude` filter which files enter processing
 *  (caudex ingestion etc.) — Jekyll-style: glob or exact, and `include` re-admits a file an
 *  `exclude` (or a default rule) would otherwise drop. */
export interface VaultConfig {
  name?: string;
  include?: string[];
  exclude?: string[];
  index?: IndexMode;
}

// jot

/** Where an untargeted jot lands: the `inbox` catch-all file, or today's daily note. */
export const JOT_TARGETS = ['inbox', 'daily-note'] as const;
export type JotTarget = typeof JOT_TARGETS[number];

/**
 * Quick-capture, config `[jot]`. A jot appends one line to a target note; `jot <text>` (or
 * `jot <name> <text>` where `<name>` doesn't resolve) lands in the catch-all chosen by
 * `target`: the `inbox` file, or today's `daily-note`. Each line is composed
 * `<bullet> <prefix> <text>`: `bullet` opts the `[lint].mkdn_bullet` char in/out; `prefix` is
 * a literal marker for findability (e.g. `jot:` or the tag `#jot`).
 */
export interface JotConfig {
  target?: JotTarget;  // catch-all destination: 'inbox' (default) | 'daily-note'
  inbox?: string;      // catch-all landing note base-name; default '_jot'
  prefix?: string;     // marker prepended after the bullet; default '' (none)
  bullet?: boolean;    // lead with the [lint].mkdn_bullet char; default true
  pad?: boolean;       // pad a blank line above the jotted line; default true
}

// semtree

/**
 * The semtree hierarchy's config: its `root` index file, plus a tree-scope filter
 * (include/exclude, mirroring VaultConfig but for the hierarchy rather than vault
 * membership). Consumer-applied: the semtree lib is content-in/tree-out and never
 * sees this; tendr picks the root + filters which index files it feeds to
 * semtree.create(). Indentation (how the index list encodes depth) is a linted
 * property in [lint]; the consumer routes it into semtree.create() opts.
 * See _roadmap/design--semtree-scope.md.
 */
export interface SemTreeConfig {
  root?: string;
  include?: string[];
  exclude?: string[];
  // `[semtree.roles]`: which doctype plays each tree role — branch (the index files that
  // seed the tree) and leaf (terminal entries). Values are doctype NAMES; defaults index/entry.
  roles?: { branch?: string; leaf?: string };
}

// attr (serialization)

// The enum option lists are the single source of truth: the union types below are
// DERIVED from them, validate.ts checks against them, and consumers (settings UIs)
// import them for their dropdowns. Add a value once, here.

/** Which engine (CAML or YAML frontmatter) is authoritative for a vault's attrs. */
export const ENGINES = ['caml', 'yaml'] as const;
export type AttrEngine = typeof ENGINES[number];

/** CAML whitespace style. */
export const CAML_SPACES = ['pretty', 'pad', 'none'] as const;
export type CamlSpace = typeof CAML_SPACES[number];

/** CAML list rendering style: markdown bullet list vs inline comma-separated. */
export const CAML_LISTS = ['mkdn', 'comma'] as const;
export type CamlList = typeof CAML_LISTS[number];

/** CAML line style, config `[attr.caml]`: the colon prefix + whitespace + list style. */
export interface CamlConfig {
  prefix?: boolean;
  space?: CamlSpace;
  list?: CamlList;
}

/**
 * Attribute serialization, config `[attr]`. How a vault's attributes are written:
 * which engine, and (caml-only) the `[attr.caml]` style sub-table — engine-specific
 * style nested under its engine's name, meaningless under yaml.
 */
export interface AttrConfig {
  engine?: AttrEngine;
  caml?: CamlConfig;
}

/**
 * The parse-relevant slice of config a parser needs: currently just which attr
 * engine is authoritative. A projection of AttrConfig for consumers that parse
 * (thresh-scan / a ParseBackend port): trug-config owns the attr-engine concept, so the
 * parse options that carry it live here rather than in each consumer. The VALUE
 * comes from getAttrEngine(config); absent, parsers default to 'caml'.
 */
export interface ParseOpts {
  attrEngine?: AttrEngine;  // default: 'caml'
}

// lint

// the one canonical Case union lives in @wikibonsai/twine-utils; config's case_* fields
// reference the full inclusive set (incl the 'kabob-case' alias).

/** Markdown bullet flavor expected in index files ('none' = bare entries). */
export const MKDN_BULLETS = ['dash', 'asterisk', 'plus', 'none'] as const;
export type MkdnBullet = typeof MKDN_BULLETS[number];

/** Indentation whitespace kind for index-file outlines. */
export const INDENT_KINDS = ['space', 'tab'] as const;
export type IndentKind = typeof INDENT_KINDS[number];

/**
 * Lint rules, config `[lint]`. General markdown formatting the linter enforces
 * (and that no single domain lib owns), plus pure quality checks. `case_*` and
 * `indent_*` are ALSO consumed at write-time by their domain (wikirefs slug
 * resolution; semtree tree-depth parsing); the linter is a cross-section reader,
 * so these live where the user reasons about them ("what I lint") and the consumer
 * routes them to the owning lib.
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

export interface TrugConfig {
  vault?: VaultConfig;
  semtree?: SemTreeConfig;
  attr?: AttrConfig;
  lint?: LintConfig;
  jot?: JotConfig;
  [key: string]: any;
}
