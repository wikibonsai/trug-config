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
  kind?: {
    [key: string]: DocKindConfig;
  };
  state?: {
    [key: string]: DocStateConfig;
  };
  // graph position (orphan / isolate) — split from state per the caudex
  // state/phase vocabulary (state = does the doc exist; phase = where it sits)
  phase?: {
    [key: string]: DocStateConfig;
  };
  /** @deprecated Use `state` instead. */
  status?: {
    [key: string]: DocStateConfig;
  };
}

// rel

export interface FamRoleConfig {
  sync?: string;
}

export interface FamConfig {
  parent?: FamRoleConfig;
  child?: FamRoleConfig;
}

export interface RefKindConfig {
  attr?: Record<string, any>;
  link?: Record<string, any>;
  embed?: Record<string, any>;
  sync?: string[];
}

export interface RelKindConfig {
  fam?: FamConfig;
  ref?: RefKindConfig;
}

export interface RelConfig {
  kind?: RelKindConfig;
}

// attr

export interface AttrIdConfig {
  alphabet?: string;
  size?: number;
}

export interface AttrTimestampConfig {
  create?: string;
  modified?: string;
  viewed?: string;
  published?: string;
}

export interface AttrUpdateConfig {
  timestamp?: AttrTimestampConfig;
  date?: AttrTimestampConfig;
}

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
  auth?: AuthConfig;
  format?: FormatConfig;
  doc?: DocConfig;
  rel?: RelConfig;
  attr?: AttrConfig;
  /** @deprecated Use `format` instead. */
  lint?: FormatConfig;
  [key: string]: any;
}

// backwards compat
/** @deprecated Use `FormatConfig` instead. */
export type LintConfig = FormatConfig;
