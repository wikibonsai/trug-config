/**
 * vault scope filter tests: gitignore-style include/exclude over paths relative to
 * the vault root. Covers the success path (default-in), edges (name at any depth, globstar lead
 * at any depth, folder cover, normalization), the precedence rule (include re-admits a
 * matched file, never one under an excluded folder), and the paths the filter refuses
 */
import assert from 'node:assert/strict';

import {
  inVault,
  filterInVault,
  filterChangeSet,
  isConfigFile,
  getVaultScope,
  DEFAULT_CONFIG,
} from '../../src/index';
import type { ChangeSet, VaultScope } from '../../src/index';

const EMPTY: VaultScope = { include: [], exclude: [] };
const DEFAULT: VaultScope = getVaultScope(DEFAULT_CONFIG);

describe('inVault', () => {

  describe('always out: `.tendr`, whatever the config says', () => {

    interface AlwaysOutCase {
      scope: VaultScope;
      root: string;
      kept: string[];
      dropped: string[];
    }

    const testAlwaysOut = (params: AlwaysOutCase) => (): void => {
      for (const path of params.kept) {
        assert.equal(inVault(path, params.scope, params.root), true, `dropped: ${path}`);
      }
      for (const path of params.dropped) {
        assert.equal(inVault(path, params.scope, params.root), false, `kept: ${path}`);
      }
    };

    it('drops a `.tendr` folder at any depth', testAlwaysOut({
      scope: EMPTY,
      root: '/vault',
      kept: ['/vault/a.md', '/vault/tendr/a.md'],
      dropped: ['/vault/.tendr/a.md', '/vault/sub/.tendr/cache/b.json'],
    }));

    it('`include` does not re-admit it', testAlwaysOut({
      scope: { include: ['**', '.tendr'], exclude: [] },
      root: '/vault',
      kept: [],
      dropped: ['/vault/.tendr/a.md'],
    }));

    it('a dot path and node_modules are in when the exclude list leaves them out', testAlwaysOut({
      scope: EMPTY,
      root: '/vault',
      kept: ['/vault/.notes/a.md', '/vault/.a.md', '/vault/node_modules/a.md'],
      dropped: [],
    }));

    it('the default exclude list drops dot paths and node_modules at any depth', testAlwaysOut({
      scope: DEFAULT,
      root: '/vault',
      kept: ['/vault/a.md', '/vault/node_modules2/a.md'],
      dropped: [
        '/vault/.notes/a.md',
        '/vault/.a.md',
        '/vault/sub/.git/a.png',
        '/vault/node_modules/a.md',
        '/vault/sub/node_modules/a.md',
      ],
    }));

    it('the default exclude list keeps the config files', testAlwaysOut({
      scope: DEFAULT,
      root: '/vault',
      kept: [
        '/vault/config.toml',
        '/vault/t.doc.toml',
        '/vault/t.attr.toml',
        '/vault/docs/config.toml',
      ],
      dropped: [],
    }));

    it('judges segments below the root only', testAlwaysOut({
      scope: DEFAULT,
      root: '/Users/x/.vaults/g',
      kept: ['/Users/x/.vaults/g/a.md'],
      dropped: ['/Users/x/.vaults/g/.tendr/a.md', '/Users/x/.vaults/g/.notes/b.md'],
    }));

  });

  describe('root: an absolute path is matched relative to the vault', () => {

    const scope: VaultScope = { include: ['drafts/keep.md'], exclude: ['/drafts/*'] };

    interface RootCase {
      path: string;
      root: string | undefined;
      kept: boolean;
    }

    const testRoot = (params: RootCase) => (): void => {
      assert.equal(inVault(params.path, scope, params.root), params.kept);
    };

    it('drops an excluded file', testRoot({
      path: '/vault/drafts/a.md',
      root: '/vault',
      kept: false,
    }));

    it('include still wins', testRoot({
      path: '/vault/drafts/keep.md',
      root: '/vault',
      kept: true,
    }));

    it('a trailing slash on root changes nothing', testRoot({
      path: '/vault/drafts/a.md',
      root: '/vault/',
      kept: false,
    }));

    it('a sibling of root is not relativized, so an anchored pattern misses it', testRoot({
      path: '/vault-2/drafts/a.md',
      root: '/vault',
      kept: true,
    }));

    it('without root an absolute path misses an anchored pattern', testRoot({
      path: '/vault/drafts/a.md',
      root: undefined,
      kept: true,
    }));

  });

  // relative paths, no root
  interface ScopeCase {
    scope: VaultScope;
    kept: string[];
    dropped: string[];
  }

  const testScope = (params: ScopeCase) => (): void => {
    for (const path of params.kept) {
      assert.equal(inVault(path, params.scope), true, `dropped: ${path}`);
    }
    for (const path of params.dropped) {
      assert.equal(inVault(path, params.scope), false, `kept: ${path}`);
    }
  };

  // success path
  it('keeps every file when no scope is configured', testScope({
    scope: EMPTY,
    kept: ['notes/a.md', 'b.md'],
    dropped: [],
  }));

  // exclude
  it('drops a file matched by an exact exclude', testScope({
    scope: { include: [], exclude: ['drafts/secret.md'] },
    kept: ['drafts/other.md'],
    dropped: ['drafts/secret.md'],
  }));

  it('drops everything under an excluded folder', testScope({
    scope: { include: [], exclude: ['drafts'] },
    kept: ['notes/a.md'],
    dropped: ['drafts/a.md', 'drafts/deep/b.md'],
  }));

  it('a bare name matches at any depth, as in gitignore', testScope({
    scope: { include: [], exclude: ['drafts'] },
    kept: ['notes/a.md'],
    dropped: ['drafts/a.md', 'notes/drafts/a.md'],
  }));

  it('a `**/` lead reaches any depth', testScope({
    scope: { include: [], exclude: ['**/drafts'] },
    kept: ['notes/a.md'],
    dropped: ['drafts/a.md', 'notes/drafts/a.md'],
  }));

  it('`config.toml` excludes the file at any depth', testScope({
    scope: { include: [], exclude: ['config.toml'] },
    kept: ['docs/a.md'],
    dropped: ['config.toml', 'docs/config.toml'],
  }));

  it('`/config.toml` excludes the root file only; a nested one stays in', testScope({
    scope: { include: [], exclude: ['/config.toml'] },
    kept: ['docs/config.toml'],
    dropped: ['config.toml'],
  }));

  it('a leading slash anchors the pattern to the vault root', testScope({
    scope: { include: [], exclude: ['/drafts'] },
    kept: ['notes/drafts/a.md'],
    dropped: ['drafts/a.md'],
  }));

  it('treats a trailing-slash exclude as a folder', testScope({
    scope: { include: [], exclude: ['drafts/'] },
    kept: ['draftsy/a.md'],   // not a false prefix
    dropped: ['drafts/a.md'],
  }));

  it('a `*` glob stays within one segment and matches at any depth', testScope({
    scope: { include: [], exclude: ['*.tmp.md'] },
    kept: ['a.md', 'a.tmp.mdx'],
    dropped: ['a.tmp.md', 'notes/a.tmp.md'],
  }));

  it('a `**/` glob matches at any depth', testScope({
    scope: { include: [], exclude: ['**/*.tmp.md'] },
    kept: ['a.md'],
    dropped: ['a.tmp.md', 'notes/a.tmp.md'],
  }));

  it('a glob that matches a folder covers the files inside it', testScope({
    scope: { include: [], exclude: ['draft*'] },
    kept: ['notes/a.md'],
    dropped: ['drafts/a.md', 'drafty/deep/b.md'],
  }));

  it('a `**` globstar crosses folders', testScope({
    scope: { include: [], exclude: ['notes/**/*.tmp.md'] },
    kept: ['notes/a.md', 'a.tmp.md'],
    dropped: ['notes/a.tmp.md', 'notes/deep/a.tmp.md'],
  }));

  it('matches a single char with `?`', testScope({
    scope: { include: [], exclude: ['note?.md'] },
    kept: ['note12.md'],
    dropped: ['note1.md'],
  }));

  // include re-admits a matched file (gitignore negation)
  it('re-admits an excluded file when include matches (include wins)', testScope({
    scope: { include: ['drafts/keep.md'], exclude: ['drafts/*.md'] },
    kept: ['drafts/keep.md'],
    dropped: ['drafts/drop.md'],
  }));

  it('re-admits a folder an exclude glob dropped, with everything inside it', testScope({
    scope: { include: ['drafts'], exclude: ['dr*'] },
    kept: ['drafts/a.md', 'drafts/deep/b.md'],
    dropped: ['drop/a.md'],
  }));

  it('cannot re-admit a file under an excluded folder: the folder is never entered', testScope({
    scope: { include: ['drafts/keep.md'], exclude: ['drafts'] },
    kept: [],
    dropped: ['drafts/keep.md', 'drafts/drop.md'],
  }));

  it('include alone does not drop the files it does not name', testScope({
    scope: { include: ['pinned.md'], exclude: [] },
    kept: ['pinned.md', 'other.md'],   // default-in still holds
    dropped: [],
  }));

  // normalization
  it('normalizes backslashes and a leading ./ before matching', testScope({
    scope: { include: [], exclude: ['drafts'] },
    kept: [],
    dropped: ['drafts\\a.md', './drafts/a.md'],
  }));

  describe('failure', () => {

    it('an empty path throws', () => {
      assert.throws((): boolean => inVault('', EMPTY), /path must not be empty/);
    });

    it('a path that climbs above the root throws', () => {
      assert.throws((): boolean => inVault('/vault/../a.md', EMPTY, '/vault'), RangeError);
    });

  });

});

describe('filterInVault', () => {

  const ROOT: string = '/vault';
  const FILES: Record<string, string> = {
    '/vault/a.md': 'A',
    '/vault/drafts/b.md': 'B',
    '/vault/drafts/keep.md': 'K',
  };

  it('an empty scope still drops `.tendr`', () => {
    const files: Record<string, string> = {
      '/vault/a.md': 'A',
      '/vault/.notes/b.md': 'B',
      '/vault/.tendr/c.json': 'C',
    };
    const kept: string[] = Object.keys(filterInVault(files, ROOT, EMPTY));
    assert.deepEqual(kept, ['/vault/a.md', '/vault/.notes/b.md']);
  });

  it('the default scope drops dot paths and node_modules', () => {
    const files: Record<string, string> = {
      '/vault/a.md': 'A',
      '/vault/.notes/b.md': 'B',
      '/vault/node_modules/c.md': 'C',
    };
    assert.deepEqual(Object.keys(filterInVault(files, ROOT, DEFAULT)), ['/vault/a.md']);
  });

  // FILES filtered by scope: `expected` holds the surviving entries, keys and values unchanged
  interface FilterCase {
    root: string;
    scope: VaultScope;
    expected: Record<string, string>;
  }

  const testFilter = (params: FilterCase) => (): void => {
    assert.deepEqual(filterInVault(FILES, params.root, params.scope), params.expected);
  };

  it('keeps everything under an empty scope', testFilter({
    root: ROOT,
    scope: EMPTY,
    expected: FILES,
  }));

  it('relativizes absolute keys against the root for matching, keeps keys unchanged', testFilter({
    root: ROOT,
    scope: { include: [], exclude: ['drafts'] },
    expected: { '/vault/a.md': 'A' },
  }));

  it('honors include precedence over exclude on relativized keys', testFilter({
    root: ROOT,
    scope: { include: ['drafts/keep.md'], exclude: ['drafts/*'] },
    expected: { '/vault/a.md': 'A', '/vault/drafts/keep.md': 'K' },
  }));

  it('tolerates a trailing slash on the root', testFilter({
    root: '/vault/',
    scope: { include: [], exclude: ['drafts'] },
    expected: { '/vault/a.md': 'A' },
  }));

  it('a key that climbs above the root throws', () => {
    const files: Record<string, string> = { '/vault/../a.md': 'A' };
    assert.throws((): Record<string, string> => filterInVault(files, ROOT, EMPTY), RangeError);
  });

});

describe('isConfigFile', () => {

  it('matches the garden config files at the vault root or nested', () => {
    assert.equal(isConfigFile('config.toml'), true);
    assert.equal(isConfigFile('/vault/config.toml'), true);
    assert.equal(isConfigFile('/vault/config.yaml'), true);
    assert.equal(isConfigFile('/vault/config.yml'), true);
    assert.equal(isConfigFile('/vault/t.doc.toml'), true);
    assert.equal(isConfigFile('/vault/t.attr.toml'), true);
    assert.equal(isConfigFile('/vault/t.doc.yaml'), true);
    assert.equal(isConfigFile('/vault/t.attr.yml'), true);
  });

  it('does not match notes, lookalikes, or partial names', () => {
    assert.equal(isConfigFile('/vault/note.md'), false);
    assert.equal(isConfigFile('/vault/myconfig.toml'), false);
    assert.equal(isConfigFile('/vault/myconfig.yaml'), false);
    assert.equal(isConfigFile('/vault/config.yaml.md'), false);
    assert.equal(isConfigFile('/vault/t.toml'), false);
    assert.equal(isConfigFile('/vault/config.toml.md'), false);
  });

  it('normalizes separators (windows paths match too)', () => {
    assert.equal(isConfigFile('C:\\vault\\config.toml'), true);
  });

});

describe('filterChangeSet', () => {

  // success path

  it('drops excluded paths from every arm of the set', () => {
    const scope: VaultScope = { include: [], exclude: ['drafts'] };
    assert.deepStrictEqual(
      filterChangeSet({
        added: ['/vault/a.md', '/vault/drafts/new.md'],
        changed: ['/vault/drafts/edit.md', '/vault/b.md'],
        removed: ['/vault/drafts/gone.md', '/vault/c.md'],
      }, '/vault', scope),
      { added: ['/vault/a.md'], changed: ['/vault/b.md'], removed: ['/vault/c.md'] });
  });

  // edges

  it('an empty scope passes everything through', () => {
    const set: ChangeSet = { added: ['/vault/a.md'], changed: [], removed: [] };
    assert.deepStrictEqual(filterChangeSet(set, '/vault', EMPTY), set);
  });

  it('include re-admits an excluded path, as the scan does', () => {
    const scope: VaultScope = { include: ['drafts/keep.md'], exclude: ['drafts/*'] };
    assert.deepStrictEqual(
      filterChangeSet(
        { added: ['/vault/drafts/keep.md', '/vault/drafts/no.md'], changed: [], removed: [] },
        '/vault',
        scope,
      ),
      { added: ['/vault/drafts/keep.md'], changed: [], removed: [] });
  });

  it('an empty set stays empty', () => {
    const scope: VaultScope = { include: [], exclude: ['drafts'] };
    const set: ChangeSet = { added: [], changed: [], removed: [] };
    assert.deepStrictEqual(filterChangeSet(set, '/vault', scope), set);
  });

  // failure

  it('a path that climbs above the root throws', () => {
    const set: ChangeSet = { added: ['/vault/../a.md'], changed: [], removed: [] };
    assert.throws((): ChangeSet => filterChangeSet(set, '/vault', EMPTY), RangeError);
  });

});
