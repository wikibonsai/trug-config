/**
 * Vault scope: which files enter processing (caudex ingestion etc.). Jekyll-style
 * `include`/`exclude` over paths RELATIVE to the vault root:
 *   - a file is in the vault by default;
 *   - dot paths and `node_modules` stay out, whatever the config says;
 *   - `exclude` drops it;
 *   - `include` re-admits it (include wins over exclude).
 * A pattern matches a path by exact equality, a directory prefix (`drafts` matches
 * `drafts/a.md`), or a glob (`*` within a segment, `**` across segments, `?` one char).
 * Paths are compared with `/` separators; keys are normalized first.
 */

import { CONFIG_FILES } from './defaults';
import type { ConfigFile } from './defaults';

/** `[vault].include` / `exclude`, already coerced to string arrays (see getVaultScope). */
export interface VaultScope {
  include: string[];
  exclude: string[];
}

/** To `/`-separated, with a leading `./` or `/` stripped so patterns and paths align. */
function normalize(p: string): string {
  return p.replace(/\\/g, '/').replace(/^\.\//, '').replace(/^\/+/, '');
}

/** A glob (`*` one segment, `**` across segments, `?` one char) as an anchored RegExp. */
function globToRegExp(glob: string): RegExp {
  let re: string = '';
  for (let i: number = 0; i < glob.length; i++) {
    const c: string = glob[i];
    if (c === '*') {
      if (glob[i + 1] === '*') {
        re += '.*';
        i++;
        if (glob[i + 1] === '/') { i++; }  // `**/` also matches zero leading dirs
      } else {
        re += '[^/]*';
      }
    } else if (c === '?') {
      re += '[^/]';
    } else if ('.+^${}()|[]\\'.includes(c)) {
      re += '\\' + c;
    } else {
      re += c;
    }
  }
  return new RegExp('^' + re + '$');
}

/** Does one include/exclude pattern match this (already normalized) path? */
function matchOne(path: string, pattern: string): boolean {
  const pat: string = normalize(pattern).replace(/\/+$/, '');
  if (pat === '') { return false; }
  if (path === pat) { return true; }                 // exact file
  if (path.startsWith(pat + '/')) { return true; }   // directory prefix
  if (/[*?]/.test(pat)) { return globToRegExp(pat).test(path); }
  return false;
}

/** Is a path in the vault under this scope? Default-in; dot paths and `node_modules` stay
 *  out; exclude drops; include re-admits (include wins). The path is matched vault-relative:
 *  pass `root` for an absolute one. */
export function inVault(path: string, scope: VaultScope, root: string = ''): boolean {
  const base: string = normalize(root).replace(/\/+$/, '');
  const norm: string = normalize(path);
  const p: string = base && norm.startsWith(base + '/') ? norm.slice(base.length + 1) : norm;
  if (p.split('/').some((seg: string): boolean => seg.startsWith('.') || seg === 'node_modules')) { return false; }
  if (scope.include.some((pat: string): boolean => matchOne(p, pat))) { return true; }
  if (scope.exclude.some((pat: string): boolean => matchOne(p, pat))) { return false; }
  return true;
}

/** Is this path one of the garden's CONFIG files — one of CONFIG_FILES or an almanac type
 *  manifest (`t.doc.toml` / `t.attr.toml`)? Consumers route a config file's disk change
 *  to a config RELOAD instead of the .md index; trug-config owns the naming, so the
 *  predicate lives here. */
export function isConfigFile(path: string): boolean {
  const name: string = normalize(path).split('/').pop() as string;
  return CONFIG_FILES.some((f: ConfigFile): boolean => f.name === name) || /^t\.[a-z]+\.(toml|yaml|yml)$/.test(name);
}

/** Filter an absolute-path→value map to the vault: each key is relativized against
 *  `root` for matching (keys are returned unchanged). Works for any value type (content
 *  strings, mtimes) so one tested relativizer serves every per-file map. */
export function filterInVault<T>(
  files: Record<string, T>,
  root: string,
  scope: VaultScope,
): Record<string, T> {
  const out: Record<string, T> = {};
  for (const [abs, value] of Object.entries(files)) {
    if (inVault(abs, scope, root)) { out[abs] = value; }
  }
  return out;
}

/** Paths that changed on disk, by kind of change. */
export interface ChangeSet {
  added: string[];
  changed: string[];
  removed: string[];
}

/** Filter a ChangeSet to the vault, so a change journal passes the same gate as the
 *  scan: without it an excluded file's change leaks into the index. */
export function filterChangeSet(set: ChangeSet, root: string, scope: VaultScope): ChangeSet {
  const keep = (paths: string[]): string[] =>
    Object.keys(filterInVault(
      Object.fromEntries(paths.map((p: string): [string, number] => [p, 0])),
      root,
      scope,
    ));
  return { added: keep(set.added), changed: keep(set.changed), removed: keep(set.removed) };
}
