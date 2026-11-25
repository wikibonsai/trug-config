/**
 * Vault scope filter tests: Jekyll-style include/exclude over paths relative to
 * the vault root. Covers the success path (default-in), edges (glob / globstar / folder
 * prefix / normalization), and the precedence rule (include re-admits an exclude).
 */
import assert from 'node:assert/strict';

import { inVault, filterInVault, filterChangeSet, isConfigFile } from '../../src/index';
import type { ChangeSet, VaultScope } from '../../src/index';

const EMPTY: VaultScope = { include: [], exclude: [] };

describe('inVault', () => {

  describe('always out: dot paths and node_modules, whatever the config says', () => {

    interface AlwaysOutCase {
      descr: string;
      scope: VaultScope;
      root: string;
      kept: string[];
      dropped: string[];
    }

    const cases: AlwaysOutCase[] = [
      {
        descr: 'drops a dot-directory member and a bare dotfile',
        scope: EMPTY,
        root: '/vault',
        kept: [],
        dropped: ['/vault/.notes/a.md', '/vault/.a.md', '/vault/sub/.git/a.png'],
      },
      {
        descr: 'drops node_modules at any depth',
        scope: EMPTY,
        root: '/vault',
        kept: [],
        dropped: ['/vault/node_modules/a.md', '/vault/sub/node_modules/a.md'],
      },
      {
        descr: 'judges segments below the root: a vault inside a dot-folder still holds its files',
        scope: EMPTY,
        root: '/Users/x/.vaults/g',
        kept: ['/Users/x/.vaults/g/a.md'],
        dropped: ['/Users/x/.vaults/g/.tendr/a.md'],
      },
      {
        descr: '`include` does not re-admit them',
        scope: { include: ['**', '.notes', 'node_modules'], exclude: [] },
        root: '/vault',
        kept: [],
        dropped: ['/vault/.notes/a.md', '/vault/node_modules/a.md'],
      },
      {
        descr: 'matches whole segments only',
        scope: EMPTY,
        root: '/vault',
        kept: ['/vault/node_modules2/a.md'],
        dropped: [],
      },
    ];

    for (const cse of cases) {
      it(cse.descr, () => {
        for (const path of cse.kept) {
          assert.equal(inVault(path, cse.scope, cse.root), true, `dropped: ${path}`);
        }
        for (const path of cse.dropped) {
          assert.equal(inVault(path, cse.scope, cse.root), false, `kept: ${path}`);
        }
      });
    }

  });

  describe('root: an absolute path is matched relative to the vault', () => {

    const scope: VaultScope = { include: ['drafts/keep.md'], exclude: ['drafts'] };

    interface RootCase {
      descr: string;
      path: string;
      root: string | undefined;
      kept: boolean;
    }

    const cases: RootCase[] = [
      {
        descr: 'drops an excluded file',
        path: '/vault/drafts/a.md',
        root: '/vault',
        kept: false,
      },
      {
        descr: 'include still wins',
        path: '/vault/drafts/keep.md',
        root: '/vault',
        kept: true,
      },
      {
        descr: 'a trailing slash on root changes nothing',
        path: '/vault/drafts/a.md',
        root: '/vault/',
        kept: false,
      },
      {
        descr: 'a sibling of root is not relativized',
        path: '/vault-2/drafts/a.md',
        root: '/vault',
        kept: true,
      },
      {
        descr: 'without root an absolute path misses a relative pattern',
        path: '/vault/drafts/a.md',
        root: undefined,
        kept: true,
      },
    ];

    for (const cse of cases) {
      it(cse.descr, () => {
        assert.equal(inVault(cse.path, scope, cse.root), cse.kept);
      });
    }

  });

  // relative paths, no root
  interface ScopeCase {
    descr: string;
    scope: VaultScope;
    kept: string[];
    dropped: string[];
  }

  const cases: ScopeCase[] = [
    // success path
    {
      descr: 'keeps every file when no scope is configured',
      scope: EMPTY,
      kept: ['notes/a.md', 'b.md'],
      dropped: [],
    },
    // exclude
    {
      descr: 'drops a file matched by an exact exclude',
      scope: { include: [], exclude: ['drafts/secret.md'] },
      kept: ['drafts/other.md'],
      dropped: ['drafts/secret.md'],
    },
    {
      descr: 'drops everything under an excluded directory (prefix match)',
      scope: { include: [], exclude: ['drafts'] },
      kept: ['notes/a.md'],
      dropped: ['drafts/a.md', 'drafts/deep/b.md'],
    },
    {
      descr: 'treats a trailing-slash exclude as a directory',
      scope: { include: [], exclude: ['drafts/'] },
      kept: ['draftsy/a.md'],   // not a false prefix
      dropped: ['drafts/a.md'],
    },
    {
      descr: 'drops files matched by a `*` glob (one segment only)',
      scope: { include: [], exclude: ['*.tmp.md'] },
      kept: ['notes/a.tmp.md', 'a.md'], // `*` does not cross `/`
      dropped: ['a.tmp.md'],
    },
    {
      descr: 'drops files matched by a `**` globstar (crosses directories)',
      scope: { include: [], exclude: ['**/*.tmp.md'] },
      kept: ['notes/a.md'],
      dropped: ['a.tmp.md', 'notes/deep/a.tmp.md'],
    },
    {
      descr: 'matches a single char with `?`',
      scope: { include: [], exclude: ['note?.md'] },
      kept: ['note12.md'],
      dropped: ['note1.md'],
    },
    // include overrides exclude (Jekyll precedence)
    {
      descr: 're-admits an excluded file when include matches (include wins)',
      scope: { include: ['drafts/keep.md'], exclude: ['drafts'] },
      kept: ['drafts/keep.md'],
      dropped: ['drafts/drop.md'],
    },
    {
      descr: 'include alone does not drop the files it does not name',
      scope: { include: ['pinned.md'], exclude: [] },
      kept: ['pinned.md', 'other.md'],   // default-in still holds
      dropped: [],
    },
    // normalization
    {
      descr: 'normalizes backslashes and a leading ./ before matching',
      scope: { include: [], exclude: ['drafts'] },
      kept: [],
      dropped: ['drafts\\a.md', './drafts/a.md'],
    },
  ];

  for (const cse of cases) {
    it(cse.descr, () => {
      for (const path of cse.kept) {
        assert.equal(inVault(path, cse.scope), true, `dropped: ${path}`);
      }
      for (const path of cse.dropped) {
        assert.equal(inVault(path, cse.scope), false, `kept: ${path}`);
      }
    });
  }

});

describe('filterInVault', () => {

  const ROOT: string = '/vault';
  const FILES: Record<string, string> = {
    '/vault/a.md': 'A',
    '/vault/drafts/b.md': 'B',
    '/vault/drafts/keep.md': 'K',
  };

  it('an empty scope still drops dot paths and node_modules', () => {
    const files: Record<string, string> = {
      '/vault/a.md': 'A',
      '/vault/.notes/b.md': 'B',
      '/vault/node_modules/c.md': 'C',
    };
    assert.deepEqual(Object.keys(filterInVault(files, ROOT, EMPTY)), ['/vault/a.md']);
  });

  // FILES filtered by scope: `expected` holds the surviving entries, keys and values unchanged
  interface FilterCase {
    descr: string;
    root: string;
    scope: VaultScope;
    expected: Record<string, string>;
  }

  const cases: FilterCase[] = [
    {
      descr: 'keeps everything under an empty scope when no path is hidden',
      root: ROOT,
      scope: EMPTY,
      expected: FILES,
    },
    {
      descr: 'relativizes absolute keys against the root for matching, keeps keys unchanged',
      root: ROOT,
      scope: { include: [], exclude: ['drafts'] },
      expected: { '/vault/a.md': 'A' },
    },
    {
      descr: 'honors include precedence over exclude on relativized keys',
      root: ROOT,
      scope: { include: ['drafts/keep.md'], exclude: ['drafts'] },
      expected: { '/vault/a.md': 'A', '/vault/drafts/keep.md': 'K' },
    },
    {
      descr: 'tolerates a trailing slash on the root',
      root: '/vault/',
      scope: { include: [], exclude: ['drafts'] },
      expected: { '/vault/a.md': 'A' },
    },
  ];

  for (const cse of cases) {
    it(cse.descr, () => {
      assert.deepEqual(filterInVault(FILES, cse.root, cse.scope), cse.expected);
    });
  }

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
    const scope: VaultScope = { include: ['drafts/keep.md'], exclude: ['drafts'] };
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

});
