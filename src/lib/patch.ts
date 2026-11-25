/**
 * Comment-preserving config save. `dumpConfigToString` rebuilds the file from the parsed
 * object and drops every comment, commented-out line, and the key order. `patchConfigString`
 * instead rewrites ONLY the lines whose value changed (and appends genuinely new
 * keys/sections), leaving comments, blank lines, key order, and unchanged (incl. multi-line)
 * values byte-identical.
 *
 * Scope: TOML. The schema is flat (sections of scalars, two string arrays, one nested table),
 * so a constrained patcher is sufficient and safe: no array-of-tables, multiline strings, or
 * inline tables. YAML falls back to the lossy dump.
 */
import { loadConfigFromString } from './load';
import { dumpConfigToString } from './dump';
import type { TrugConfig } from './types';

type Cfg = Record<string, any>;

/** drop quoted spans and a trailing `#` comment so bracket and comment detection skip them */
function stripQuotesAndComment(s: string): string {
  let out: string = '';
  let q: string | null = null;
  for (let i: number = 0; i < s.length; i++) {
    const c: string = s[i];
    if (q) { if (c === q) q = null; continue; }
    if (c === '"' || c === "'") { q = c; continue; }
    if (c === '#') break;
    out += c;
  }
  return out;
}

/** net unclosed `[` on a line (for detecting a multi-line array value) */
function bracketDelta(line: string): number {
  let d: number = 0;
  for (const c of stripQuotesAndComment(line)) { if (c === '[') d++; else if (c === ']') d--; }
  return d;
}

/** index in a value string just past the value token (quoted string / inline array / scalar) */
function valueEnd(text: string): number {
  const c: string = text[0];
  if (c === '"' || c === "'") {
    for (let i: number = 1; i < text.length; i++) {
      if (c === '"' && text[i] === '\\') { i++; continue; }
      if (text[i] === c) return i + 1;
    }
    return text.length;
  }
  if (c === '[') {
    let depth: number = 0;
    let q: string | null = null;
    for (let i: number = 0; i < text.length; i++) {
      const ch: string = text[i];
      if (q) { if (ch === q) q = null; continue; }
      if (ch === '"' || ch === "'") { q = ch; continue; }
      else if (ch === '[') depth++;
      else if (ch === ']') { depth--; if (depth === 0) return i + 1; }
      else if (ch === '#') break;
    }
    return text.length; // unterminated here → multi-line array
  }
  const m: RegExpMatchArray | null = text.match(/^[^\s#]*/);
  return m ? m[0].length : text.length;
}

/** the trailing `# comment` of a line (with its leading whitespace), '' if none */
function trailingComment(line: string): string {
  let q: string | null = null;
  for (let i: number = 0; i < line.length; i++) {
    const c: string = line[i];
    if (q) { if (c === q) q = null; continue; }
    if (c === '"' || c === "'") { q = c; continue; }
    if (c === '#') {
      const ws: RegExpMatchArray | null = line.slice(0, i).match(/\s*$/);
      return (ws ? ws[0] : '') + line.slice(i);
    }
  }
  return '';
}

function serializeScalar(v: unknown): string {
  if (typeof v === 'boolean' || typeof v === 'number') return String(v);
  return JSON.stringify(typeof v === 'string' ? v : String(v));
}
function serialize(v: unknown): string {
  if (Array.isArray(v)) return '[' + v.map(serializeScalar).join(', ') + ']';
  return serializeScalar(v);
}

function valuesEqual(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) || Array.isArray(b)) return JSON.stringify(a) === JSON.stringify(b);
  if (a === b) return true;
  if (a === null || a === undefined || b === null || b === undefined) return false;
  if (typeof a !== 'object' && typeof b !== 'object') return String(a) === String(b);
  return JSON.stringify(a) === JSON.stringify(b);
}

function isSubtable(v: unknown): boolean {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}
function sectionObj(root: Cfg, path: string[]): Cfg | undefined {
  let o: unknown = root;
  for (const p of path) {
    if (o && typeof o === 'object') o = (o as Cfg)[p];
    else return undefined;
  }
  return (o && typeof o === 'object' && !Array.isArray(o)) ? (o as Cfg) : undefined;
}

interface Block { path: string[]; header: string | null; body: string[]; }
const HEADER_RE: RegExp = /^\s*\[([^[\]]+)\]\s*(#.*)?$/;
const KEY_RE: RegExp = /^(\s*)([A-Za-z0-9_.-]+)(\s*=\s*)(.*)$/;

function blockIndent(body: string[]): string {
  for (const line of body) {
    if (line.trim().startsWith('#')) continue;
    const m: RegExpMatchArray | null = line.match(KEY_RE);
    if (m) return m[1];
  }
  return '  ';
}

function patchToml(original: string, config: Cfg): string {
  const old: Cfg = loadConfigFromString(original, '.toml') as Cfg;
  const nl: string = original.includes('\r\n') ? '\r\n' : '\n';
  const endsNl: boolean = /\r?\n$/.test(original);
  const lines: string[] = original.split(/\r?\n/);
  if (endsNl) lines.pop(); // the trailing '' from the final newline

  // split into blocks by section header
  const blocks: Block[] = [{ path: [], header: null, body: [] }];
  for (const line of lines) {
    const hm: RegExpMatchArray | null = line.match(HEADER_RE);
    if (hm && !line.trim().startsWith('#')) {
      blocks.push({ path: hm[1].trim().split('.').map((s) => s.trim()), header: line, body: [] });
    } else {
      blocks[blocks.length - 1].body.push(line);
    }
  }

  // rewrite each block in place
  for (const b of blocks) {
    const newSec: Cfg | undefined = sectionObj(config, b.path);
    const oldSec: Cfg | undefined = sectionObj(old, b.path);
    const indent: string = blockIndent(b.body);
    const out: string[] = [];
    const seen: Set<string> = new Set();
    for (let i: number = 0; i < b.body.length; i++) {
      const line: string = b.body[i];
      const km: RegExpMatchArray | null = line.match(KEY_RE);
      if (!km || line.trim().startsWith('#')) { out.push(line); continue; }
      const key: string = km[2];
      // consume the value span (a multi-line array runs until its brackets balance)
      let endIdx: number = i;
      let depth: number = bracketDelta(km[4]);
      while (depth > 0 && endIdx + 1 < b.body.length) {
        endIdx++;
        depth += bracketDelta(b.body[endIdx]);
      }
      seen.add(key);
      const newVal: unknown = newSec ? newSec[key] : undefined;
      const oldVal: unknown = oldSec ? oldSec[key] : undefined;
      if (newVal === undefined) { i = endIdx; continue; } // key cleared → drop the whole span
      if (valuesEqual(newVal, oldVal)) {
        for (let j: number = i; j <= endIdx; j++) out.push(b.body[j]); // unchanged → verbatim
      } else {
        const prefix: string = km[1] + km[2] + km[3];
        const rest: string = (endIdx === i)
                           ? km[4].slice(valueEnd(km[4]))
                           : trailingComment(b.body[endIdx]);
        out.push(prefix + serialize(newVal) + rest);
      }
      i = endIdx;
    }
    // append new scalar/array keys for this section (objects are their own sections)
    if (newSec) {
      const add: string[] = [];
      for (const [k, v] of Object.entries(newSec)) {
        if (seen.has(k) || isSubtable(v)) continue;
        add.push(indent + k + ' = ' + serialize(v));
      }
      if (add.length) {
        let idx: number = out.length;
        while (idx > 0 && out[idx - 1].trim() === '') idx--;
        out.splice(idx, 0, ...add);
      }
    }
    b.body = out;
  }

  // reassemble, then append brand-new sections (present in config, absent from the file)
  const outLines: string[] = [];
  for (const b of blocks) {
    if (b.header !== null) outLines.push(b.header);
    outLines.push(...b.body);
  }
  const existing: Set<string> = new Set(blocks.map((b) => b.path.join('.')));

  const newSections: Array<{ path: string[]; obj: Cfg }> = [];
  (function walk(obj: Cfg, path: string[]): void {
    for (const [k, v] of Object.entries(obj)) {
      if (!isSubtable(v)) continue;
      const p: string[] = [...path, k];
      newSections.push({ path: p, obj: v as Cfg });
      walk(v as Cfg, p);
    }
  })(config, []);
  for (const { path, obj } of newSections) {
    if (existing.has(path.join('.'))) continue;
    const scalarKeys: Array<[string, unknown]> = Object.entries(obj)
                                                       .filter(([, v]: [string, unknown]): boolean => !isSubtable(v));
    if (scalarKeys.length === 0) continue; // a table with only subtables needs no header of its own
    if (outLines.length && outLines[outLines.length - 1].trim() !== '') outLines.push('');
    outLines.push('[' + path.join('.') + ']');
    for (const [k, v] of scalarKeys) outLines.push('  ' + k + ' = ' + serialize(v));
  }

  let result: string = outLines.join(nl);
  if (endsNl) result += nl;
  return result;
}

function isTable(v: unknown): v is Cfg {
  return isSubtable(v) && !(v instanceof Date);
}

/** an undefined value, or a table holding only those: toml has no text for it */
function isAbsent(v: unknown): boolean {
  return v === undefined || (isTable(v) && Object.values(v).every(isAbsent));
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
    loaded = loadConfigFromString(patched, '.toml') as Cfg;
  } catch (e) {
    const { message }: Error = e as Error;
    throw new Error(`config save refused: the patched toml does not parse: ${message}`, { cause: e });
  }
  const diff: string | undefined = firstDiff(loaded, config, []);
  if (diff !== undefined) {
    throw new Error(`config save refused: the patched toml changes ${diff}`);
  }
}

/**
 * Serialize `config` back to its file text, preserving the ORIGINAL's comments / order /
 * formatting for everything that didn't change. TOML only; YAML uses the (lossy) dump.
 * Throws when the patched TOML would not load back as `config`.
 * @param original - the current on-disk file text
 * @param config - the edited config object
 * @param ext - 'toml' (default) | 'yaml' | 'yml' (leading dot ok)
 */
export function patchConfigString(
  original: string,
  config: TrugConfig,
  ext: string = 'toml',
): string {
  const e: string = ext.toLowerCase().replace(/^\./, '');
  if (e.includes('yaml') || e.includes('yml')) return dumpConfigToString(config, ext);
  const patched: string = patchToml(original, config as Cfg);
  assertSaves(patched, config as Cfg);
  return patched;
}
