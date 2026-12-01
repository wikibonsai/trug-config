/**
 * Typed accessors: read a parsed TrugConfig's sections as enum-guarded values, with the
 * schema's defaults applied.
 */

import { DEFAULT_VAULT } from '../default/defaults';
import type {
  TrugConfig,
  VaultConfig,
  SemTreeConfig,
  AttrEngine,
  CamlSpace,
  CamlList,
  JotTarget,
} from './types';

/** `[attr].engine`: the authoritative serializer. Defaults to `caml`. */
export function getAttrEngine(config: TrugConfig): AttrEngine {
  return config.attr?.engine === 'yaml' ? 'yaml' : 'caml';
}

/** How generated CAML attr lines are shaped (from `[attr]`), enum-guarded + defaulted. */
export interface CamlFormat {
  space: CamlSpace;
  prefix: boolean;
  list: CamlList;
}

/** `[attr.caml]` (space / prefix / list) → the CAML write shape. */
export function getCamlFormat(config: TrugConfig): CamlFormat {
  const caml: NonNullable<TrugConfig['attr']>['caml'] = config.attr?.caml;
  const space: unknown = caml?.space;
  return {
    space: (space === 'pretty' || space === 'pad' || space === 'none') ? space : 'pretty',
    prefix: caml?.prefix !== false,
    list: caml?.list === 'comma' ? 'comma' : 'mkdn',
  };
}

/** `[semtree].root`: the root index filename. Defaults to `i.root`. */
export function getSemtreeRoot(config: TrugConfig): string {
  return config.semtree?.root || 'i.root';
}

/** `[<section>].<key>` as a pattern list. A value that is not a list, or a list holding a
 *  non-string, throws an Error naming the key and the type it got. */
function asPatterns(
  section: 'vault' | 'semtree',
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

/** `[vault].include` / `exclude`: the vault scope filter. A config without an `exclude` key
 *  reads the default list; one that sets the key replaces the whole list. An absent `include`
 *  is empty. A key that is not a list of strings throws, naming the key and the type it got.
 *  Feed the result to inVault / filterInVault / compileVaultScope (see ./vault-scope). */
export function getVaultScope(config: TrugConfig): { include: string[]; exclude: string[] } {
  const vault: VaultConfig | undefined = config.vault;
  const include: unknown = vault?.include === undefined ? [] : vault.include;
  const exclude: unknown = vault?.exclude === undefined ? DEFAULT_VAULT.exclude : vault.exclude;
  return {
    include: asPatterns('vault', 'include', include),
    exclude: asPatterns('vault', 'exclude', exclude),
  };
}

/** `[semtree].include` / `exclude`: the tree-scope filter. An absent key is empty. A key that
 *  is not a list of strings throws, naming the key and the type it got. */
export function getSemtreeScope(config: TrugConfig): { include: string[]; exclude: string[] } {
  const semtree: SemTreeConfig | undefined = config.semtree;
  const include: unknown = semtree?.include === undefined ? [] : semtree.include;
  const exclude: unknown = semtree?.exclude === undefined ? [] : semtree.exclude;
  return {
    include: asPatterns('semtree', 'include', include),
    exclude: asPatterns('semtree', 'exclude', exclude),
  };
}

/** `[semtree.roles]`: which doctype NAME plays each tree role: `branch` (index files that seed
 *  the tree) / `leaf` (terminal entries). Defaults: branch 'index', leaf 'entry'. */
export function getSemtreeRoles(config: TrugConfig): { branch: string; leaf: string } {
  return {
    branch: config.semtree?.roles?.branch || 'index',
    leaf: config.semtree?.roles?.leaf || 'entry',
  };
}

/** `[lint].mkdn_bullet` as the actual bullet CHARACTER ('' when 'none'); defaults to '-'. */
export function getBulletChar(config: TrugConfig): string {
  switch (config.lint?.mkdn_bullet) {
    case 'asterisk': return '*';
    case 'plus':     return '+';
    case 'none':     return '';
    default:         return '-';   // 'dash' + absent
  }
}

/** How a jot line is composed (from `[jot]`), defaulted. `bullet` is the EFFECTIVE leading
 *  bullet (the `[lint].mkdn_bullet` char, or '' when disabled / 'none'); consumers compose
 *  `[bullet, prefix, text]` space-joined and append the line to `inbox` (catch-all) or the
 *  resolved target. */
export interface JotFormat {
  target: JotTarget;
  inbox: string;
  prefix: string;
  bullet: string;
  pad: boolean;
}

/** `[jot]` (target / inbox / prefix / bullet / pad) → the jot line shape, defaulted. */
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

/** `[lint].case_header` → what a header completion INSERTS: the html-id slug, or the
 *  Markdown header text verbatim. `Title Case` preserves the text; any slug case (kebab /
 *  lower / snake) inserts the html id. */
export function getHeaderFormat(config: TrugConfig): 'html-id' | 'Markdown Text' {
  return config.lint?.case_header === 'Title Case' ? 'Markdown Text' : 'html-id';
}

// Generic section-field editors: read/write a `[section].key` on a config object, pruning
// a key when set to '' so the serialized config stays clean.

export type ConfigObj = Record<string, any>;

function ensureSection(config: ConfigObj, section: string): ConfigObj {
  if (!config[section] || typeof config[section] !== 'object') config[section] = {};
  return config[section] as ConfigObj;
}

/** Read a section field as a string ('' when absent); scalars are coerced. */
export function readField(config: ConfigObj, section: string, key: string): string {
  const s: ConfigObj | undefined = config[section] as ConfigObj | undefined;
  const v: unknown = s ? s[key] : undefined;
  return v === undefined || v === null ? '' : String(v);
}

/** Set a section field; an empty value removes the key so the config stays clean. */
export function setField(config: ConfigObj, section: string, key: string, value: string): void {
  const s: ConfigObj = ensureSection(config, section);
  if (value === '') delete s[key];
  else s[key] = value;
}

function ensureSubSection(config: ConfigObj, section: string, sub: string): ConfigObj {
  const s: ConfigObj = ensureSection(config, section);
  if (!s[sub] || typeof s[sub] !== 'object') s[sub] = {};
  return s[sub] as ConfigObj;
}

/** Read a nested `[section.sub].key` field as a string ('' when absent); scalars are coerced. */
export function readSubField(config: ConfigObj, section: string, sub: string, key: string): string {
  const s: ConfigObj | undefined = config[section] as ConfigObj | undefined;
  const ss: ConfigObj | undefined = s ? (s[sub] as ConfigObj | undefined) : undefined;
  const v: unknown = ss ? ss[key] : undefined;
  return v === undefined || v === null ? '' : String(v);
}

/** Set a nested `[section.sub].key`; an empty value removes the key, and an emptied
 *  sub-table is removed too (the section stays for its other keys) so the config stays clean. */
export function setSubField(
  config: ConfigObj,
  section: string,
  sub: string,
  key: string,
  value: string,
): void {
  if (value === '') {
    const s: ConfigObj | undefined = config[section] as ConfigObj | undefined;
    const ss: ConfigObj | undefined = s ? (s[sub] as ConfigObj | undefined) : undefined;
    if (ss) {
      delete ss[key];
      if (Object.keys(ss).length === 0) delete (s as ConfigObj)[sub];
    }
    return;
  }
  ensureSubSection(config, section, sub)[key] = value;
}

/** Read a boolean nested `[section.sub].key`, falling back when absent (real booleans). */
export function readSubFieldBool(
  config: ConfigObj,
  section: string,
  sub: string,
  key: string,
  fallback: boolean,
): boolean {
  const s: ConfigObj | undefined = config[section] as ConfigObj | undefined;
  const ss: ConfigObj | undefined = s ? (s[sub] as ConfigObj | undefined) : undefined;
  const v: unknown = ss ? ss[key] : undefined;
  return typeof v === 'boolean' ? v : fallback;
}

/** Set a boolean nested `[section.sub].key`. */
export function setSubFieldBool(
  config: ConfigObj,
  section: string,
  sub: string,
  key: string,
  value: boolean,
): void {
  ensureSubSection(config, section, sub)[key] = value;
}

/** Read a boolean section field, falling back when absent (real booleans; a string
 *  read/set would silently retype them). */
export function readFieldBool(
  config: ConfigObj,
  section: string,
  key: string,
  fallback: boolean,
): boolean {
  const s: ConfigObj | undefined = config[section] as ConfigObj | undefined;
  const v: unknown = s ? s[key] : undefined;
  return typeof v === 'boolean' ? v : fallback;
}

/** Set a boolean section field. */
export function setFieldBool(
  config: ConfigObj,
  section: string,
  key: string,
  value: boolean,
): void {
  ensureSection(config, section)[key] = value;
}

/** Read a numeric section field, falling back when absent or non-numeric. */
export function readFieldNumber(
  config: ConfigObj,
  section: string,
  key: string,
  fallback: number,
): number {
  const s: ConfigObj | undefined = config[section] as ConfigObj | undefined;
  const v: unknown = s ? s[key] : undefined;
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

/** Set a numeric section field. */
export function setFieldNumber(
  config: ConfigObj,
  section: string,
  key: string,
  value: number,
): void {
  ensureSection(config, section)[key] = value;
}

/** Read a section field as a string array (non-strings dropped; [] when absent). */
export function readFieldList(config: ConfigObj, section: string, key: string): string[] {
  const s: ConfigObj | undefined = config[section] as ConfigObj | undefined;
  const v: unknown = s ? s[key] : undefined;
  return Array.isArray(v) ? v.filter((x: unknown): x is string => typeof x === 'string') : [];
}

/** Set a section field to a string array, dropping blank entries; an empty list removes
 *  the key so the serialized config stays clean. */
export function setFieldList(
  config: ConfigObj,
  section: string,
  key: string,
  values: string[],
): void {
  const clean: string[] = values.map((v: string): string => v.trim())
                                .filter((v: string): boolean => v !== '');
  const s: ConfigObj = ensureSection(config, section);
  if (clean.length === 0) delete s[key];
  else s[key] = clean;
}
