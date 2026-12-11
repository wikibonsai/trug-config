/**
 * typed accessors: read a parsed TrugConfig's sections as enum-guarded values, with the
 * schema's defaults applied
 */

import { DEFAULT_VAULT } from '../default/defaults';
import type {
  TrugConfig,
  VaultConfig,
  KnowtreeConfig,
  AttrEngine,
  CamlSpace,
  CamlList,
  JotTarget,
} from './types';

/** how generated CAML attr lines are shaped (from `[attr]`), enum-guarded + defaulted */
export interface CamlFormat {
  space: CamlSpace;
  prefix: boolean;
  list: CamlList;
}

/**
 * a jot line's shape from `[jot]`, defaulted; `bullet` is the EFFECTIVE `[lint].mkdn_bullet`
 * char ('' when off); consumers append `[bullet, prefix, text]` space-joined to `inbox` or a target
 */
export interface JotFormat {
  target: JotTarget;
  inbox: string;
  prefix: string;
  bullet: string;
  pad: boolean;
}

/** a config object the section-field editors read and write */
export type ConfigObj = Record<string, any>;

/** `[attr].engine`: the authoritative serializer. Defaults to `caml` */
export function getAttrEngine(config: TrugConfig): AttrEngine {
  return config.attr?.engine === 'yaml' ? 'yaml' : 'caml';
}

/** `[attr.caml]` (space / prefix / list) → the CAML write shape */
export function getCamlFormat(config: TrugConfig): CamlFormat {
  const caml: NonNullable<TrugConfig['attr']>['caml'] = config.attr?.caml;
  const space: unknown = caml?.space;
  return {
    space: (space === 'pretty' || space === 'pad' || space === 'none') ? space : 'pretty',
    prefix: caml?.prefix !== false,
    list: caml?.list === 'comma' ? 'comma' : 'mkdn',
  };
}

/** `[knowtree].root`: the root index filename. Defaults to `i.root` */
export function getKnowtreeRoot(config: TrugConfig): string {
  return config.knowtree?.root || 'i.root';
}

/**
 * `[<section>].<key>` as a pattern list. A value that is not a list, or a list holding a
 * non-string, throws an Error naming the key and the type it got
 */
function asPatterns(
  section: 'vault' | 'knowtree',
  key: 'include' | 'exclude',
  v: unknown,
): string[] {
  const kind = (x: unknown): string => (x === null ? 'null' : typeof x);
  if (!Array.isArray(v)) {
    throw new Error(`[${section}].${key} must be a list of patterns, got ${kind(v)}`);
  }
  const bad: number = v.findIndex((item: unknown): boolean => typeof item !== 'string');
  if (bad !== -1) {
    const got: string = `${kind(v[bad])} at index ${bad}`;
    throw new Error(`[${section}].${key} must be a list of patterns, got ${got}`);
  }
  return v as string[];
}

/**
 * `[vault].include` / `exclude`: the vault scope filter. A config without an `exclude` key
 * reads the default list; one that sets the key replaces the whole list. An absent `include`
 * is empty. A key that is not a list of strings throws, naming the key and the type it got.
 * Feed the result to inVault / filterInVault / compileVaultScope (see ./vault-scope)
 */
export function getVaultScope(config: TrugConfig): { include: string[]; exclude: string[] } {
  const vault: VaultConfig | undefined = config.vault;
  const include: unknown = vault?.include === undefined ? [] : vault.include;
  const exclude: unknown = vault?.exclude === undefined ? DEFAULT_VAULT.exclude : vault.exclude;
  return {
    include: asPatterns('vault', 'include', include),
    exclude: asPatterns('vault', 'exclude', exclude),
  };
}

/**
 * `[knowtree].include` / `exclude`: the tree-scope filter. An absent key is empty. A key that
 * is not a list of strings throws, naming the key and the type it got
 */
export function getKnowtreeScope(config: TrugConfig): { include: string[]; exclude: string[] } {
  const knowtree: KnowtreeConfig | undefined = config.knowtree;
  const include: unknown = knowtree?.include === undefined ? [] : knowtree.include;
  const exclude: unknown = knowtree?.exclude === undefined ? [] : knowtree.exclude;
  return {
    include: asPatterns('knowtree', 'include', include),
    exclude: asPatterns('knowtree', 'exclude', exclude),
  };
}

/**
 * `[knowtree.roles]`: which doctype NAME plays each tree role: `branch` (index files that seed
 * the tree) / `leaf` (terminal entries). Defaults: branch 'index', leaf 'entry'
 */
export function getKnowtreeRoles(config: TrugConfig): { branch: string; leaf: string } {
  return {
    branch: config.knowtree?.roles?.branch || 'index',
    leaf: config.knowtree?.roles?.leaf || 'entry',
  };
}

/** `[lint].mkdn_bullet` as the actual bullet CHARACTER ('' when 'none'); defaults to '-' */
export function getBulletChar(config: TrugConfig): string {
  switch (config.lint?.mkdn_bullet) {
    case 'asterisk': return '*';
    case 'plus':     return '+';
    case 'none':     return '';
    default:         return '-';   // 'dash' + absent
  }
}

/** `[jot]` (target / inbox / prefix / bullet / pad) → the jot line shape, defaulted */
export function getJotFormat(config: TrugConfig): JotFormat {
  const useBullet: boolean = config.jot?.bullet ?? true;
  return {
    target: config.jot?.target === 'daily-note' ? 'daily-note' : 'inbox',
    inbox: config.jot?.inbox || '_jot',
    prefix: config.jot?.prefix ?? '',
    bullet: useBullet ? getBulletChar(config) : '',
    pad: config.jot?.pad ?? true,
  };
}

/**
 * `[lint].case_header` → what a header completion INSERTS: the html-id slug, or the
 * Markdown header text verbatim. `Title Case` preserves the text; any slug case (kebab /
 * lower / snake) inserts the html id
 */
export function getHeaderFormat(config: TrugConfig): 'html-id' | 'Markdown Text' {
  return config.lint?.case_header === 'Title Case' ? 'Markdown Text' : 'html-id';
}

// Generic section-field editors: read/write a `[section].key` on a config object, pruning
// a key when set to '' so the serialized config stays clean. A dotted section names a
// sub-table the way its TOML header does: `'knowtree.roles'` is `[knowtree.roles]`.

/** the table a dotted section names, or undefined when a table on the way is absent */
function findTable(section: string, config: ConfigObj): ConfigObj | undefined {
  let table: unknown = config;
  for (const name of section.split('.')) {
    if (!table || typeof table !== 'object') return undefined;
    table = (table as ConfigObj)[name];
  }
  return (table && typeof table === 'object') ? table as ConfigObj : undefined;
}

/** the table a dotted section names, creating each absent table on the way */
function ensureTable(section: string, config: ConfigObj): ConfigObj {
  let table: ConfigObj = config;
  for (const name of section.split('.')) {
    if (!table[name] || typeof table[name] !== 'object') table[name] = {};
    table = table[name] as ConfigObj;
  }
  return table;
}

/**
 * remove a key, then each sub-table the removal empties; the section itself stays for its
 * other keys. An absent table changes nothing
 */
function removeKey(key: string, section: string, config: ConfigObj): void {
  const names: string[] = section.split('.');
  const tables: ConfigObj[] = [];
  let table: unknown = config;
  for (const name of names) {
    if (!table || typeof table !== 'object') return;
    table = (table as ConfigObj)[name];
    tables.push(table as ConfigObj);
  }
  if (!table || typeof table !== 'object') return;
  delete (table as ConfigObj)[key];
  for (let i: number = tables.length - 1; i > 0; i--) {
    if (Object.keys(tables[i]).length > 0) return;
    delete tables[i - 1][names[i]];
  }
}

/** the raw value at a section field, or undefined when absent */
function readRaw(key: string, section: string, config: ConfigObj): unknown {
  const table: ConfigObj | undefined = findTable(section, config);
  return table ? table[key] : undefined;
}

/** read a section field as a string ('' when absent); scalars are coerced */
export function readField(key: string, section: string, config: ConfigObj): string {
  const v: unknown = readRaw(key, section, config);
  return v === undefined || v === null ? '' : String(v);
}

/**
 * set a section field; an empty value removes the key, and a sub-table it empties, so the
 * config stays clean
 */
export function setField(key: string, value: string, section: string, config: ConfigObj): void {
  if (value === '') removeKey(key, section, config);
  else ensureTable(section, config)[key] = value;
}

/**
 * read a boolean section field, falling back when absent (real booleans; a string
 * read/set would silently retype them)
 */
export function readFieldBool(
  key: string,
  fallback: boolean,
  section: string,
  config: ConfigObj,
): boolean {
  const v: unknown = readRaw(key, section, config);
  return typeof v === 'boolean' ? v : fallback;
}

/** set a boolean section field */
export function setFieldBool(
  key: string,
  value: boolean,
  section: string,
  config: ConfigObj,
): void {
  ensureTable(section, config)[key] = value;
}

/** read a numeric section field, falling back when absent or non-numeric */
export function readFieldNumber(
  key: string,
  fallback: number,
  section: string,
  config: ConfigObj,
): number {
  const v: unknown = readRaw(key, section, config);
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

/** set a numeric section field */
export function setFieldNumber(
  key: string,
  value: number,
  section: string,
  config: ConfigObj,
): void {
  ensureTable(section, config)[key] = value;
}

/** read a section field as a string array (non-strings dropped; [] when absent) */
export function readFieldList(key: string, section: string, config: ConfigObj): string[] {
  const v: unknown = readRaw(key, section, config);
  return Array.isArray(v) ? v.filter((x: unknown): x is string => typeof x === 'string') : [];
}

/**
 * set a section field to a string array, dropping blank entries; an empty list removes
 * the key, and a sub-table it empties, so the serialized config stays clean
 */
export function setFieldList(
  key: string,
  values: string[],
  section: string,
  config: ConfigObj,
): void {
  const clean: string[] = values.map((v: string): string => v.trim())
                                .filter((v: string): boolean => v !== '');
  if (clean.length === 0) removeKey(key, section, config);
  else ensureTable(section, config)[key] = clean;
}
