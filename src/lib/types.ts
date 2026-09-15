// garden

export interface GardenConfig {
  title?: string;
  root?: string;
  include?: string[];
  exclude?: string[];
  index?: 'file' | 'cache' | 'db';
  confirm?: boolean;
  save?: 'auto' | 'manual';
}

// semtree

/**
 * The semtree hierarchy's config: its `root` index file, plus a tree-scope filter
 * (include/exclude, mirroring GardenConfig but for the hierarchy rather than vault
 * membership). Consumer-applied: the semtree lib is content-in/tree-out and never
 * sees this — tendr picks the root + filters which index files it feeds to
 * semtree.create(). See _roadmap/design--semtree-scope.md.
 */
export interface SemTreeConfig {
  root?: string;
  include?: string[];
  exclude?: string[];
}

// auth

/** @deprecated Unconsumed — dropped from the default config until agent-mode auth
 *  ships and something actually reads it. Still parsed for old vaults. */
export interface AuthConfig {
  mode?: 'user' | 'agent';
  owner?: string;
  agent?: string;
  password?: boolean;
}

// format (replaces lint)

/** The metadata serialization format — config `[format].attrs`. Which engine (CAML or
 *  YAML frontmatter) is authoritative for a vault's attrs. */
export type AttrEngine = 'caml' | 'yaml';

// 'kabob-case' is the deprecated misspelling — accepted as a 'kebab-case' alias
export type CaseValue = 'Title Case' | 'lower case' | 'kebab-case' | 'kabob-case' | 'snake_case';

export interface FormatConfig {
  case_title?: CaseValue;
  case_file?: CaseValue;
  header?: 'html-id' | 'Markdown Text';
  mkdn_bullet?: 'dash' | 'asterisk' | 'plus' | 'none';
  indent_kind?: 'space' | 'tab';
  indent_size?: number;
  attrs?: AttrEngine;
  caml_prefix?: boolean;
  caml_space?: 'pretty' | 'pad' | 'none';
}

// doc

export interface DocKindConfig {
  path?: string;
  prefix?: string;
  color?: string;
  // the kind's display symbol — an emoji today, eventually custom svg
  icon?: string;
  /** @deprecated Use `icon` instead. */
  emoji?: string;
}

export interface DocStateConfig {
  color?: string;
  // the state's display symbol — an emoji today, eventually custom svg
  icon?: string;
  /** @deprecated Use `icon` instead. */
  emoji?: string;
}

export interface DocConfig {
  // NB: the default/template rows moved to almanac t.doc.toml ([doc] merge +
  // [template]); `kind` is not yet deprecated because the app still reads/writes
  // it (template path/prefix, settings panel) — deprecate after the app repoints.
  kind?: {
    [key: string]: DocKindConfig;
  };
  /** @deprecated State presentation is theming (@wikibonsai/styles), not vault
   *  config — nothing ever consumed this. Still parsed for old vaults. */
  state?: {
    [key: string]: DocStateConfig;
  };
  /** @deprecated Phase presentation is theming (@wikibonsai/styles), not vault
   *  config — nothing ever consumed this. Still parsed for old vaults. */
  phase?: {
    [key: string]: DocStateConfig;
  };
  /** @deprecated Use `state` instead. */
  status?: {
    [key: string]: DocStateConfig;
  };
}

// rel
// @deprecated section — the sync vocabulary these pointed at is declared (and
// almanac-validated) on t.attr.toml rows (`sync =`); the fam-binding idea, if ever
// built, is a row key too (e.g. `hypernym = { ..., fam = "parent" }`). Still parsed.

/** @deprecated See the `rel` section note above. */
export interface FamRoleConfig {
  sync?: string;
}

/** @deprecated See the `rel` section note above. */
export interface FamConfig {
  parent?: FamRoleConfig;
  child?: FamRoleConfig;
}

/** @deprecated See the `rel` section note above. */
export interface RefKindConfig {
  attr?: Record<string, any>;
  link?: Record<string, any>;
  embed?: Record<string, any>;
  sync?: string[];
}

/** @deprecated See the `rel` section note above. */
export interface RelKindConfig {
  fam?: FamConfig;
  ref?: RefKindConfig;
}

/** @deprecated See the `rel` section note above. */
export interface RelConfig {
  kind?: RelKindConfig;
}

// attr
// @deprecated section — pointer-style bindings ("the attr named X plays role Y" /
// "compute Z writes to attr X") whose facts are declared on almanac t.attr.toml rows
// instead (`compute =`, with per-attr params as sibling keys — the id nanoid opts ride
// the id row exactly like `case` rides title; generateId({alphabet, size}) IS the
// row-key shape). The row direction can't drift; the pointer direction did. Still parsed.

/** @deprecated See the `attr` section note above. */
export interface AttrIdConfig {
  alphabet?: string;
  size?: number;
}

/** @deprecated See the `attr` section note above. */
export interface AttrTimestampConfig {
  create?: string;
  modified?: string;
  viewed?: string;
  published?: string;
}

/** @deprecated See the `attr` section note above. */
export interface AttrUpdateConfig {
  timestamp?: AttrTimestampConfig;
  date?: AttrTimestampConfig;
}

/** @deprecated See the `attr` section note above. */
export interface AttrConfig {
  title?: string;
  def?: string;
  tag?: string;
  open?: string;
  id?: AttrIdConfig;
  update?: AttrUpdateConfig;
}

// root

export interface TrugConfig {
  garden?: GardenConfig;
  semtree?: SemTreeConfig;
  /** @deprecated Unconsumed; no longer planted. */
  auth?: AuthConfig;
  format?: FormatConfig;
  // `doc.kind` still consumed app-side; `doc.state`/`doc.phase` deprecated (see DocConfig)
  doc?: DocConfig;
  /** @deprecated Sync vocab lives on t.attr.toml rows; no longer planted. */
  rel?: RelConfig;
  /** @deprecated Attr behavior lives on t.attr.toml rows; no longer planted. */
  attr?: AttrConfig;
  /** @deprecated Use `format` instead. */
  lint?: FormatConfig;
  [key: string]: any;
}

// backwards compat
/** @deprecated Use `FormatConfig` instead. */
export type LintConfig = FormatConfig;
