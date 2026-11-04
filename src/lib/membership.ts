/**
 * Vault membership: which files enter processing (caudex ingestion etc.). Jekyll-style
 * `include`/`exclude` over paths RELATIVE to the vault root:
 *   - a file is a member by default;
 *   - `exclude` drops it;
 *   - `include` re-admits it (include wins over exclude).
 * A pattern matches a path by exact equality, a directory prefix (`drafts` matches
 * `drafts/a.md`), or a glob (`*` within a segment, `**` across segments, `?` one char).
 * Paths are compared with `/` separators; keys are normalized first.
 */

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

/** Is a vault-root-relative path a member under this scope? Default-in; exclude drops;
 *  include re-admits (include wins). */
export function isVaultMember(path: string, scope: VaultScope): boolean {
  const p: string = normalize(path);
  if (scope.include.some((pat: string): boolean => matchOne(p, pat))) { return true; }
  if (scope.exclude.some((pat: string): boolean => matchOne(p, pat))) { return false; }
  return true;
}

/** Is this path one of the garden's CONFIG files — `config.toml` or an almanac type
 *  manifest (`t.doc.toml` / `t.attr.toml`)? Consumers route a config file's disk change
 *  to a config RELOAD instead of the .md index; trug-config owns the naming, so the
 *  predicate lives here. */
export function isConfigFile(path: string): boolean {
  return /(?:^|\/)(?:config|t\.[a-z]+)\.toml$/.test(normalize(path));
}

/** Filter an absolute-path→value map to vault members: each key is relativized against
 *  `root` for matching (keys are returned unchanged). Works for any value type (content
 *  strings, mtimes) so one tested relativizer serves every per-file map. An empty scope is
 *  a no-op — the same map object is returned, so unconfigured vaults pay nothing. */
export function filterVaultMembers<T>(
  files: Record<string, T>,
  root: string,
  scope: VaultScope,
): Record<string, T> {
  if (scope.include.length === 0 && scope.exclude.length === 0) { return files; }
  const base: string = normalize(root).replace(/\/+$/, '');
  const out: Record<string, T> = {};
  for (const [abs, value] of Object.entries(files)) {
    const norm: string = normalize(abs);
    const rel: string = base && norm.startsWith(base + '/') ? norm.slice(base.length + 1) : norm;
    if (isVaultMember(rel, scope)) { out[abs] = value; }
  }
  return out;
}

/** Paths that changed on disk, by kind of change. */
export interface ChangeSet {
  added: string[];
  changed: string[];
  removed: string[];
}

/** Filter a ChangeSet to vault members, so a change journal passes the same gate as the
 *  scan: without it an excluded file's change leaks into the index. */
export function filterChangeSet(set: ChangeSet, root: string, scope: VaultScope): ChangeSet {
  const keep = (paths: string[]): string[] =>
    Object.keys(filterVaultMembers(
      Object.fromEntries(paths.map((p: string): [string, number] => [p, 0])),
      root,
      scope,
    ));
  return { added: keep(set.added), changed: keep(set.changed), removed: keep(set.removed) };
}
