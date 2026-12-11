/**
 * comment-preserving config save. `dumpConfigToString` rebuilds the file from the parsed
 * object and drops every comment, commented-out line, and the key order. `patchConfigString`
 * instead rewrites ONLY the values that changed (and appends genuinely new keys, sections and
 * array-of-tables entries), leaving comments, blank lines, key order, and unchanged values
 * byte-identical. Every value is found by its full key path, so quoted keys, dotted keys,
 * inline tables, arrays of tables, dates and multi-line strings all patch in place.
 *
 * Scope: TOML. YAML falls back to the lossy dump
 */
import toml from '@iarna/toml';

import { loadConfigFromString } from './load';
import { dumpConfigToString } from './dump';
import type { TrugConfig } from './types';

type Cfg = Record<string, any>;

// lexing

/**
 * one statement of the file: a header, a key/value (all
 * the lines its value spans), or a blank or comment line
 */
interface Stmt {
  kind: 'header' | 'kv' | 'trivia';
  text: string;        // the statement's text, without its final line break
  keys: string[];      // the header's table path, or the kv's key path
  aot: boolean;        // a `[[header]]`
  valueStart: number;  // kv only: the value's span in `text`
  valueEnd: number;
}

const BARE_KEY_RE: RegExp = /[A-Za-z0-9_-]+/y;
/** a date followed by a space and a time is one value */
const SCALAR_RE: RegExp = /(?:\d{4}-\d{2}-\d{2} (?=\d{2}:))?[^\s,\]}#]+/y;

function skipWs(src: string, i: number): number {
  while (src[i] === ' ' || src[i] === '\t') i++;
  return i;
}

/** past whitespace, line breaks, and comments (inside arrays and inline tables) */
function skipBlank(src: string, i: number): number {
  for (;;) {
    while (src[i] === ' ' || src[i] === '\t' || src[i] === '\r' || src[i] === '\n') i++;
    if (src[i] !== '#') return i;
    const nl: number = src.indexOf('\n', i);
    if (nl === -1) return src.length;
    i = nl;
  }
}

/** the end of the line holding `i`, before its line break */
function lineEnd(src: string, i: number): number {
  const nl: number = src.indexOf('\n', i);
  if (nl === -1) return src.length;
  return (nl > i && src[nl - 1] === '\r') ? nl - 1 : nl;
}

function skipString(src: string, i: number): number {
  const q: string = src[i];
  const triple: boolean = src.startsWith(q + q + q, i);
  const close: string = triple ? q + q + q : q;
  let j: number = i + close.length;
  while (j < src.length) {
    if (q === '"' && src[j] === '\\') { j += 2; continue; }
    if (src.startsWith(close, j)) {
      j += close.length;
      // up to two quotes may close a multi-line string's content
      for (let extra: number = 0; triple && extra < 2 && src[j] === q; extra++) j++;
      return j;
    }
    j++;
  }
  return j;
}

/** past a key path: bare or quoted parts joined by dots */
function skipKey(src: string, i: number): number {
  for (;;) {
    i = skipWs(src, i);
    if (src[i] === '"' || src[i] === "'") {
      i = skipString(src, i);
    } else {
      BARE_KEY_RE.lastIndex = i;
      if (BARE_KEY_RE.test(src)) i = BARE_KEY_RE.lastIndex;
    }
    const next: number = skipWs(src, i);
    if (src[next] !== '.') return i;
    i = next + 1;
  }
}

function skipValue(src: string, i: number): number {
  const c: string = src[i];
  if (c === '"' || c === "'") return skipString(src, i);
  if (c === '[' || c === '{') {
    const close: string = (c === '[') ? ']' : '}';
    let j: number = skipBlank(src, i + 1);
    while (j < src.length && src[j] !== close) {
      if (c === '{') j = skipWs(src, skipWs(src, skipKey(src, j)) + 1); // past `key =`
      j = skipBlank(src, skipValue(src, j));
      if (src[j] === ',') j = skipBlank(src, j + 1);
    }
    return j + 1;
  }
  SCALAR_RE.lastIndex = i;
  return SCALAR_RE.test(src) ? SCALAR_RE.lastIndex : i;
}

/** the key names of a key path's text, unquoted and unescaped by the toml parser itself */
function keyNames(text: string): string[] {
  const names: string[] = [];
  let o: unknown = toml.parse(text + ' = 0');
  while (isTable(o)) {
    const name: string = Object.keys(o)[0];
    names.push(name);
    o = o[name];
  }
  return names;
}

/** the file's statements, in order; `src` must already parse */
function lex(src: string): Stmt[] {
  const stmts: Stmt[] = [];
  let i: number = 0;
  while (i < src.length) {
    const start: number = i;
    const j: number = skipWs(src, i);
    let stmt: Stmt;
    if (src[j] === '[') {
      const aot: boolean = src[j + 1] === '[';
      const keyStart: number = j + (aot ? 2 : 1);
      const keyEnd: number = skipKey(src, keyStart);
      const end: number = lineEnd(src, keyEnd);
      stmt = {
        kind: 'header',
        text: src.slice(start, end),
        keys: keyNames(src.slice(keyStart, keyEnd)),
        aot,
        valueStart: 0,
        valueEnd: 0,
      };
    } else if (j < src.length && src[j] !== '#' && src[j] !== '\r' && src[j] !== '\n') {
      const keyEnd: number = skipKey(src, j);
      const valueStart: number = skipWs(src, skipWs(src, keyEnd) + 1); // past `=`
      const valueEnd: number = skipValue(src, valueStart);
      const end: number = lineEnd(src, valueEnd);
      stmt = {
        kind: 'kv',
        text: src.slice(start, end),
        keys: keyNames(src.slice(j, keyEnd)),
        aot: false,
        valueStart: valueStart - start,
        valueEnd: valueEnd - start,
      };
    } else {
      const end: number = lineEnd(src, j);
      stmt = {
        kind: 'trivia',
        text: src.slice(start, end),
        keys: [],
        aot: false,
        valueStart: 0,
        valueEnd: 0,
      };
    }
    stmts.push(stmt);
    i = start + stmt.text.length;
    if (src[i] === '\r') i++;
    if (src[i] === '\n') i++;
  }
  return stmts;
}

// values

function isTable(v: unknown): v is Cfg {
  return v !== null && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date);
}

/** an undefined value, or a table holding only those: toml has no text for it */
function isAbsent(v: unknown): boolean {
  return v === undefined || (isTable(v) && Object.values(v).every(isAbsent));
}

/** the value at `path`, through tables and arrays; own keys only */
function getPath(root: unknown, path: string[]): unknown {
  let o: unknown = root;
  for (const p of path) {
    if (o === null || typeof o !== 'object' || o instanceof Date) return undefined;
    if (!Object.prototype.hasOwnProperty.call(o, p)) return undefined;
    o = (o as Cfg)[p];
  }
  return o;
}

function serializeKey(key: string): string {
  return /^[A-Za-z0-9_-]+$/.test(key) ? key : JSON.stringify(key);
}

function serialize(v: unknown): string {
  if (v instanceof Date) return v.toISOString();
  if (Array.isArray(v)) return '[' + v.map(serialize).join(', ') + ']';
  if (isTable(v)) {
    const pairs: string[] = Object.entries(v)
                                  .filter(([, x]: [string, unknown]): boolean => x !== undefined)
                                  .map(([k, x]: [string, unknown]): string =>
                                         serializeKey(k) + ' = ' + serialize(x)
                                       );
    return pairs.length ? '{ ' + pairs.join(', ') + ' }' : '{}';
  }
  if (typeof v === 'number') {
    if (Number.isNaN(v)) return 'nan';
    if (!Number.isFinite(v)) return (v > 0) ? 'inf' : '-inf';
    return String(v);
  }
  if (typeof v === 'boolean') return String(v);
  return JSON.stringify(typeof v === 'string' ? v : String(v)).replace(/\x7f/g, '\\u007F');
}

// patching

/** a header and the statements under it; the first block has no header */
interface Block {
  header: Stmt | null;
  path: string[];      // the table's full path; an array-of-tables entry adds its index
  raw: string[];       // the header's own keys
  items: Stmt[];
  added: boolean;      // appended by this save
}

/** where a table's new keys go: its block, and the dotted prefix they need there */
interface Home {
  block: Block;
  rel: string[];
}

const pathKey = (path: string[]): string => JSON.stringify(path);

/** a block this save appends under a new `[header]` or `[[header]]` */
function addedBlock(raw: string[], path: string[], aot: boolean): Block {
  const keys: string = raw.map(serializeKey).join('.');
  const text: string = aot ? `[[${keys}]]` : `[${keys}]`;
  const header: Stmt = { kind: 'header', text, keys: raw, aot, valueStart: 0, valueEnd: 0 };
  return { header, path, raw, items: [], added: true };
}

function blockIndent(b: Block): string {
  const kv: Stmt | undefined = b.items.find((s: Stmt): boolean => s.kind === 'kv');
  return kv ? (kv.text.match(/^\s*/) as RegExpMatchArray)[0] : '  ';
}

/** insert a key/value line before the block's trailing blank lines */
function insertLine(b: Block, text: string): void {
  let idx: number = b.items.length;
  while (idx > 0
      && b.items[idx - 1].kind === 'trivia'
      && b.items[idx - 1].text.trim() === '') idx--;
  b.items.splice(idx, 0, { kind: 'kv', text, keys: [], aot: false, valueStart: 0, valueEnd: 0 });
}

function patchToml(original: string, config: Cfg): string {
  const old: Cfg = loadConfigFromString('.toml', original) as Cfg;
  const nl: string = original.includes('\r\n') ? '\r\n' : '\n';
  const endsNl: boolean = original === '' || /\n$/.test(original);

  // split into blocks by header, resolving each array-of-tables entry to its index
  const root: Block = { header: null, path: [], raw: [], items: [], added: false };
  const blocks: Block[] = [root];
  const aotLen: Map<string, number> = new Map();
  for (const s of lex(original)) {
    if (s.kind !== 'header') { blocks[blocks.length - 1].items.push(s); continue; }
    const path: string[] = [];
    s.keys.forEach((k: string, n: number): void => {
      path.push(k);
      const count: number | undefined = aotLen.get(pathKey(path));
      if (s.aot && n === s.keys.length - 1) {
        aotLen.set(pathKey(path), (count ?? 0) + 1);
        path.push(String(count ?? 0));
      } else if (count !== undefined) {
        path.push(String(count - 1));
      }
    });
    blocks.push({ header: s, path, raw: s.keys, items: [], added: false });
  }

  // a path inside an array-of-tables entry
  const inEntry = (path: string[]): boolean => path.some((_p: string, n: number): boolean =>
                                                           aotLen.has(pathKey(path.slice(0, n)))
                                                         );

  // where each table already in the file is defined, and which paths a kv owns whole
  const homes: Map<string, Home> = new Map();
  const owned: Set<string> = new Set();
  for (const b of blocks) {
    if (!homes.has(pathKey(b.path))) homes.set(pathKey(b.path), { block: b, rel: [] });
    for (const s of b.items) {
      if (s.kind !== 'kv') continue;
      for (let n: number = 1; n < s.keys.length; n++) {
        const table: string = pathKey([...b.path, ...s.keys.slice(0, n)]);
        if (!homes.has(table)) homes.set(table, { block: b, rel: s.keys.slice(0, n) });
      }
    }
  }

  // rewrite each changed value in place; drop cleared keys and removed array-of-tables entries
  const kept: Block[] = [];
  for (const b of blocks) {
    // a table inside an array-of-tables entry goes when the config no longer holds it
    if (inEntry(b.path) && !isTable(getPath(config, b.path))) continue;
    const items: Stmt[] = [];
    for (const s of b.items) {
      if (s.kind !== 'kv') { items.push(s); continue; }
      const full: string[] = [...b.path, ...s.keys];
      owned.add(pathKey(full));
      const next: unknown = getPath(config, full);
      if (next === undefined || next === null) continue; // toml has no null: the guard refuses it
      if (firstDiff(next, getPath(old, full), []) !== undefined) {
        s.text = s.text.slice(0, s.valueStart) + serialize(next) + s.text.slice(s.valueEnd);
      }
      items.push(s);
    }
    b.items = items;
    kept.push(b);
  }

  // place a key the file lacks: in its table's block, dotted into an array-of-tables entry,
  // or under a new header
  function place(parent: string[], raw: string[], key: string, v: unknown): void {
    let home: Home | undefined = homes.get(pathKey(parent));
    let rel: string[] = [];
    if (!home && inEntry(parent)) {
      let n: number = parent.length;
      while (!homes.has(pathKey(parent.slice(0, n)))) n--;
      home = homes.get(pathKey(parent.slice(0, n))) as Home;
      rel = parent.slice(n);
    }
    if (!home) {
      const block: Block = addedBlock(raw, parent, false);
      kept.push(block);
      home = { block, rel: [] };
      homes.set(pathKey(parent), home);
    }
    const keyText: string = [...home.rel, ...rel, key].map(serializeKey).join('.');
    insertLine(home.block, blockIndent(home.block) + keyText + ' = ' + serialize(v));
  }

  function addMissing(obj: Cfg, path: string[], raw: string[]): void {
    const entries: Array<[string, unknown]> = Object.entries(obj);
    // a table's own keys before its subtables, so a new header comes before its children
    for (const [k, v] of entries) {
      const p: string[] = [...path, k];
      if (v === undefined || v === null || isTable(v) || owned.has(pathKey(p))) continue;
      const len: number | undefined = aotLen.get(pathKey(p));
      // an emptied array of tables has no entry to head a block, so it is written as `k = []`
      if (len === undefined || !Array.isArray(v) || v.length === 0) {
        place(path, raw, k, v);
        continue;
      }
      v.forEach((entry: unknown, n: number): void => {
        if (!isTable(entry)) return; // not an entry toml can write: the guard refuses it
        const at: string[] = [...p, String(n)];
        if (n >= len) {
          const block: Block = addedBlock([...raw, k], at, true);
          kept.push(block);
          homes.set(pathKey(at), { block, rel: [] });
        }
        addMissing(entry, at, [...raw, k]);
      });
    }
    for (const [k, v] of entries) {
      if (isTable(v) && !owned.has(pathKey([...path, k]))) addMissing(v, [...path, k], [...raw, k]);
    }
  }
  addMissing(config, [], []);

  // reassemble; an appended block is set off by a blank line
  const lines: string[] = [];
  for (const b of kept) {
    if (b.added && lines.length && lines[lines.length - 1].trim() !== '') lines.push('');
    if (b.header) lines.push(b.header.text);
    for (const s of b.items) lines.push(s.text);
  }
  const result: string = lines.join(nl);
  return (endsNl && lines.length) ? result + nl : result;
}

/** the dotted path of the first value that differs, undefined when none does */
function firstDiff(a: unknown, b: unknown, path: string[]): string | undefined {
  if (isAbsent(a) && isAbsent(b)) return undefined;
  const bothTables: boolean = isTable(a) && isTable(b);
  const bothArrays: boolean = Array.isArray(a) && Array.isArray(b);
  if (bothTables || bothArrays) {
    const keys: Set<string> = new Set([...Object.keys(a as Cfg), ...Object.keys(b as Cfg)]);
    for (const key of keys) {
      const diff: string | undefined = firstDiff((a as Cfg)[key], (b as Cfg)[key], [...path, key]);
      if (diff !== undefined) return diff;
    }
    return undefined;
  }
  const same: boolean = (a instanceof Date && b instanceof Date)
                      ? a.getTime() === b.getTime()
                      : Object.is(a, b);
  return same ? undefined : path.join('.');
}

/** throws unless the patched text loads back as `config` */
function assertSaves(patched: string, config: Cfg): void {
  let loaded: Cfg;
  try {
    loaded = loadConfigFromString('.toml', patched) as Cfg;
  } catch (e) {
    const { message }: Error = e as Error;
    throw new Error(
      `config save refused: the patched toml does not parse: ${message}`,
      { cause: e },
    );
  }
  const diff: string | undefined = firstDiff(loaded, config, []);
  if (diff !== undefined) {
    throw new Error(`config save refused: the patched toml changes ${diff}`);
  }
}

/**
 * serialize `config` back to its file text, preserving the ORIGINAL's comments / order /
 * formatting for everything that didn't change. TOML only; YAML uses the (lossy) dump.
 * `original` is the current on-disk file text; `ext` is 'toml' (default) | 'yaml' | 'yml'
 * (leading dot ok)
 * @throws when the patched TOML would not load back as `config`, or `ext` is not toml, yaml or yml
 */
export function patchConfigString(
  original: string,
  config: TrugConfig,
  ext: string = 'toml',
): string {
  // yaml is dumped whole, and the dump refuses a format it does not know
  if (ext.toLowerCase().replace(/^\./, '') !== 'toml') return dumpConfigToString(config, ext);
  const patched: string = patchToml(original, config as Cfg);
  assertSaves(patched, config as Cfg);
  return patched;
}
