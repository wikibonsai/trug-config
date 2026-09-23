// vault

/** Vault identity + membership. */
export interface VaultConfig {
  title?: string;
  include?: string[];
  exclude?: string[];
  index?: 'file' | 'cache' | 'db';
}

// semtree

/**
 * The semtree hierarchy's config: its `root` index file, plus a tree-scope filter
 * (include/exclude, mirroring VaultConfig but for the hierarchy rather than vault
 * membership). Consumer-applied: the semtree lib is content-in/tree-out and never
 * sees this — tendr picks the root + filters which index files it feeds to
 * semtree.create(). Indentation (how the index list encodes depth) is a linted
 * property in [lint]; the consumer routes it into semtree.create() opts.
 * See _roadmap/design--semtree-scope.md.
 */
export interface SemTreeConfig {
  root?: string;
  include?: string[];
  exclude?: string[];
}

// attr (serialization)

/** Which engine (CAML or YAML frontmatter) is authoritative for a vault's attrs. */
export type AttrEngine = 'caml' | 'yaml';

/** CAML whitespace style. */
export type CamlSpace = 'pretty' | 'pad' | 'none';

/** CAML list rendering style — markdown bullet list vs inline comma-separated. */
export type CamlList = 'mkdn' | 'comma';

/**
 * Attribute serialization — config `[attr]`. How a vault's attributes are written:
 * which engine, and (caml-only) the colon prefix + whitespace + list style.
 * caml_prefix/caml_space/caml_list are engine-specific style, kept with `engine`
 * since they are meaningless under yaml.
 */
export interface AttrConfig {
  engine?: AttrEngine;
  caml_prefix?: boolean;
  caml_space?: CamlSpace;
  caml_list?: CamlList;
}

// lint

// 'kabob-case' is an accepted alias of 'kebab-case'
export type CaseValue = 'Title Case' | 'lower case' | 'kebab-case' | 'kabob-case' | 'snake_case';
export type MkdnBullet = 'dash' | 'asterisk' | 'plus' | 'none';
export type IndentKind = 'space' | 'tab';

/**
 * Lint rules — config `[lint]`. General markdown formatting the linter enforces
 * (and that no single domain lib owns), plus pure quality checks. `case_*` and
 * `indent_*` are ALSO consumed at write-time by their domain (wikirefs slug
 * resolution; semtree tree-depth parsing) — the linter is a cross-section reader,
 * so these live where the user reasons about them ("what I lint") and the consumer
 * routes them to the owning lib.
 */
export interface LintConfig {
  case_file?: CaseValue;
  case_header?: CaseValue;
  mkdn_bullet?: MkdnBullet;
  indent_kind?: IndentKind;
  indent_size?: number;
  col_width?: number;
  strict?: boolean;
  spell?: boolean;
  grammar?: boolean;
}

// doc

export interface DocKindConfig {
  path?: string;
  prefix?: string;
  color?: string;
  // the kind's display symbol — an emoji today, eventually custom svg
  icon?: string;
}

export interface DocConfig {
  // doc.kind is consumed app-side (template path/prefix, settings panel, colors); the
  // default/template doctype rows live in almanac t.doc.toml.
  kind?: {
    [key: string]: DocKindConfig;
  };
}

// root

export interface TrugConfig {
  vault?: VaultConfig;
  semtree?: SemTreeConfig;
  attr?: AttrConfig;
  lint?: LintConfig;
  doc?: DocConfig;
  [key: string]: any;
}
