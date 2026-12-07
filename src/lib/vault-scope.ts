/**
 * vault scope: which files enter processing. `[vault].include` / `exclude` hold gitignore
 * patterns over paths RELATIVE to the vault root (the pattern rules are in the README):
 *   - a file is in the vault by default;
 *   - every pattern starts at the vault root: `drafts` and `*.log` match root entries only,
 *     and a pattern led by `**` and a slash reaches any depth;
 *   - `exclude` drops what it matches, and a matched folder takes everything under it;
 *   - `include` re-admits a matched file or folder, never anything under an excluded folder,
 *     since the walk does not enter one;
 *   - a `.tendr` folder stays out at any depth, whatever the lists say.
 * Matching is case sensitive. Paths are compared with `/` separators
 */

import ignore from 'ignore';
import type { Ignore } from 'ignore';

import { CONFIG_FILES } from './defaults';
import type { ConfigFile } from './defaults';

/** `[vault].include` / `exclude`, already coerced to string arrays (see getVaultScope) */
export interface VaultScope {
  include: string[];
  exclude: string[];
}

/**
 * a scope compiled once, so a walk judges each entry it meets with one call. A path is
 * vault-relative, or absolute under the root the gate was built with
 */
export interface VaultGate {
  /** is this file in the vault */
  file(path: string): boolean;
  /** does the walk enter this folder: false when the scope excludes it */
  folder(path: string): boolean;
}

/** the folder no scope admits, at any depth: the tool's own cache and manifests */
const ALWAYS_EXCLUDED: string = '**/.tendr';

/** to `/`-separated, with a leading `./` or `/` stripped so patterns and paths align */
function normalize(p: string): string {
  return p.replace(/\\/g, '/').replace(/^\.\//, '').replace(/^\/+/, '');
}

/**
 * a pattern as gitignore reads it, placed at the vault root: a `./` lead spells the root as
 * `/`, and a name with no slash before its last character gets that lead, so `drafts`,
 * `drafts/` and `*.log` name root entries. A pattern a slash already places, as `a/b` or a
 * `**` lead followed by a slash, stays as written
 */
function toGitignore(pattern: string): string {
  const pat: string = pattern.replace(/^\.\//, '/');
  const placed: boolean = pat === '' || pat.startsWith('/') || pat.slice(0, -1).includes('/');
  return placed ? pat : '/' + pat;
}

/**
 * compile a scope into the file and folder judgments a walk makes. Pass `root` when the
 * paths judged are absolute
 */
export function compileVaultScope(scope: VaultScope, root: string = ''): VaultGate {
  const base: string = normalize(root).replace(/\/+$/, '');
  // later rules win, as in gitignore: include negates an exclude, and `.tendr` closes the list
  const rules: Ignore = ignore({ ignorecase: false }).add([
    ...scope.exclude.map(toGitignore),
    ...scope.include.map((pattern: string): string => '!' + toGitignore(pattern)),
    ALWAYS_EXCLUDED,
  ]);
  const relative = (path: string): string => {
    const norm: string = normalize(path);
    const rel: string = base && norm.startsWith(base + '/') ? norm.slice(base.length + 1) : norm;
    if (rel === '') { throw new TypeError(`vault scope: path must not be empty: "${path}"`); }
    return rel;
  };
  return {
    file: (path: string): boolean => !rules.ignores(relative(path)),
    // a trailing slash marks the entry as a folder, so folder-only patterns apply to it
    folder: (path: string): boolean => {
      const rel: string = relative(path);
      return !rules.ignores(rel.endsWith('/') ? rel : rel + '/');
    },
  };
}

/**
 * is a path in the vault under this scope? The path is matched vault-relative: pass `root`
 * for an absolute one
 */
export function inVault(path: string, scope: VaultScope, root: string = ''): boolean {
  return compileVaultScope(scope, root).file(path);
}

/**
 * is this path a config file: one of CONFIG_FILES, or a type manifest
 * (`t.doc.toml` / `t.attr.toml`)?
 */
export function isConfigFile(path: string): boolean {
  const name: string = normalize(path).split('/').pop() as string;
  return CONFIG_FILES.some((f: ConfigFile): boolean => f.name === name) || /^t\.[a-z]+\.(toml|yaml|yml)$/.test(name);
}

/**
 * filter an absolute-path→value map to the vault: each key is relativized against
 * `root` for matching (keys are returned unchanged)
 */
export function filterInVault<T>(
  files: Record<string, T>,
  root: string,
  scope: VaultScope,
): Record<string, T> {
  const gate: VaultGate = compileVaultScope(scope, root);
  const out: Record<string, T> = {};
  for (const [abs, value] of Object.entries(files)) {
    if (gate.file(abs)) { out[abs] = value; }
  }
  return out;
}

/** paths that changed on disk, by kind of change */
export interface ChangeSet {
  added: string[];
  changed: string[];
  removed: string[];
}

/**
 * filter a ChangeSet to the vault, so a change journal passes the same gate as the
 * scan: without it an excluded file's change leaks into the index
 */
export function filterChangeSet(set: ChangeSet, root: string, scope: VaultScope): ChangeSet {
  const keep = (paths: string[]): string[] =>
    Object.keys(filterInVault(
      Object.fromEntries(paths.map((p: string): [string, number] => [p, 0])),
      root,
      scope,
    ));
  return { added: keep(set.added), changed: keep(set.changed), removed: keep(set.removed) };
}
