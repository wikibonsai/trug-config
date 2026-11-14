/**
 * Vault scope filter tests: Jekyll-style include/exclude over paths relative to
 * the vault root. Covers the success path (default-in), edges (glob / globstar / dir
 * prefix / normalization), and the precedence rule (include re-admits an exclude).
 */
import assert from 'node:assert/strict';

import { inVault, filterInVault, filterChangeSet, isConfigFile } from '../../src/index';
import type { ChangeSet, VaultScope } from '../../src/index';

const EMPTY: VaultScope = { include: [], exclude: [] };

describe('inVault', () => {

  describe('always out: dot paths and node_modules, whatever the config says', () => {

    it('drops a dot-directory member and a bare dotfile', () => {
      assert.equal(inVault('/vault/.notes/a.md', EMPTY, '/vault'), false);
      assert.equal(inVault('/vault/.a.md', EMPTY, '/vault'), false);
      assert.equal(inVault('/vault/sub/.git/a.png', EMPTY, '/vault'), false);
    });

    it('drops node_modules at any depth', () => {
      assert.equal(inVault('/vault/node_modules/a.md', EMPTY, '/vault'), false);
      assert.equal(inVault('/vault/sub/node_modules/a.md', EMPTY, '/vault'), false);
    });

    it('judges segments below the root: a vault inside a dot-directory still holds its files', () => {
      assert.equal(inVault('/Users/x/.vaults/g/a.md', EMPTY, '/Users/x/.vaults/g'), true);
      assert.equal(inVault('/Users/x/.vaults/g/.tendr/a.md', EMPTY, '/Users/x/.vaults/g'), false);
    });

    it('`include` does not re-admit them', () => {
      const scope: VaultScope = { include: ['**', '.notes', 'node_modules'], exclude: [] };
      assert.equal(inVault('/vault/.notes/a.md', scope, '/vault'), false);
      assert.equal(inVault('/vault/node_modules/a.md', scope, '/vault'), false);
    });

    it('matches whole segments only', () => {
      assert.equal(inVault('/vault/node_modules2/a.md', EMPTY, '/vault'), true);
    });

  });

  describe('root: an absolute path is matched relative to the vault', () => {

    const scope: VaultScope = { include: ['drafts/keep.md'], exclude: ['drafts'] };

    it('drops an excluded file', () => {
      assert.equal(inVault('/vault/drafts/a.md', scope, '/vault'), false);
    });

    it('include still wins', () => {
      assert.equal(inVault('/vault/drafts/keep.md', scope, '/vault'), true);
    });

    it('a trailing slash on root changes nothing', () => {
      assert.equal(inVault('/vault/drafts/a.md', scope, '/vault/'), false);
    });

    it('a sibling of root is not relativized', () => {
      assert.equal(inVault('/vault-2/drafts/a.md', scope, '/vault'), true);
    });

    it('without root an absolute path misses a relative pattern', () => {
      assert.equal(inVault('/vault/drafts/a.md', scope), true);
    });

  });

  // success path

  it('keeps every file when no scope is configured', () => {
    assert.equal(inVault('notes/a.md', EMPTY), true);
    assert.equal(inVault('b.md', EMPTY), true);
  });

  // exclude

  it('drops a file matched by an exact exclude', () => {
    const scope: VaultScope = { include: [], exclude: ['drafts/secret.md'] };
    assert.equal(inVault('drafts/secret.md', scope), false);
    assert.equal(inVault('drafts/other.md', scope), true);
  });

  it('drops everything under an excluded directory (prefix match)', () => {
    const scope: VaultScope = { include: [], exclude: ['drafts'] };
    assert.equal(inVault('drafts/a.md', scope), false);
    assert.equal(inVault('drafts/deep/b.md', scope), false);
    assert.equal(inVault('notes/a.md', scope), true);
  });

  it('treats a trailing-slash exclude as a directory', () => {
    const scope: VaultScope = { include: [], exclude: ['drafts/'] };
    assert.equal(inVault('drafts/a.md', scope), false);
    assert.equal(inVault('draftsy/a.md', scope), true);   // not a false prefix
  });

  it('drops files matched by a `*` glob (one segment only)', () => {
    const scope: VaultScope = { include: [], exclude: ['*.tmp.md'] };
    assert.equal(inVault('a.tmp.md', scope), false);
    assert.equal(inVault('notes/a.tmp.md', scope), true); // `*` does not cross `/`
    assert.equal(inVault('a.md', scope), true);
  });

  it('drops files matched by a `**` globstar (crosses directories)', () => {
    const scope: VaultScope = { include: [], exclude: ['**/*.tmp.md'] };
    assert.equal(inVault('a.tmp.md', scope), false);
    assert.equal(inVault('notes/deep/a.tmp.md', scope), false);
    assert.equal(inVault('notes/a.md', scope), true);
  });

  it('matches a single char with `?`', () => {
    const scope: VaultScope = { include: [], exclude: ['note?.md'] };
    assert.equal(inVault('note1.md', scope), false);
    assert.equal(inVault('note12.md', scope), true);
  });

  // include overrides exclude (Jekyll precedence)

  it('re-admits an excluded file when include matches (include wins)', () => {
    const scope: VaultScope = { include: ['drafts/keep.md'], exclude: ['drafts'] };
    assert.equal(inVault('drafts/keep.md', scope), true);
    assert.equal(inVault('drafts/drop.md', scope), false);
  });

  it('include alone does not drop the files it does not name', () => {
    const scope: VaultScope = { include: ['pinned.md'], exclude: [] };
    assert.equal(inVault('pinned.md', scope), true);
    assert.equal(inVault('other.md', scope), true);   // default-in still holds
  });

  // normalization

  it('normalizes backslashes and a leading ./ before matching', () => {
    const scope: VaultScope = { include: [], exclude: ['drafts'] };
    assert.equal(inVault('drafts\\a.md', scope), false);
    assert.equal(inVault('./drafts/a.md', scope), false);
  });

});

describe('filterInVault', () => {

  const ROOT: string = '/vault';
  const FILES: Record<string, string> = {
    '/vault/a.md': 'A',
    '/vault/drafts/b.md': 'B',
    '/vault/drafts/keep.md': 'K',
  };

  it('keeps everything under an empty scope when no path is hidden', () => {
    assert.deepEqual(filterInVault(FILES, ROOT, EMPTY), FILES);
  });

  it('an empty scope still drops dot paths and node_modules', () => {
    const files: Record<string, string> = {
      '/vault/a.md': 'A',
      '/vault/.notes/b.md': 'B',
      '/vault/node_modules/c.md': 'C',
    };
    assert.deepEqual(Object.keys(filterInVault(files, ROOT, EMPTY)), ['/vault/a.md']);
  });

  it('relativizes absolute keys against the root for matching, keeps keys unchanged', () => {
    const scope: VaultScope = { include: [], exclude: ['drafts'] };
    const out: Record<string, string> = filterInVault(FILES, ROOT, scope);
    assert.deepEqual(Object.keys(out), ['/vault/a.md']);
    assert.equal(out['/vault/a.md'], 'A');
  });

  it('honors include precedence over exclude on relativized keys', () => {
    const scope: VaultScope = { include: ['drafts/keep.md'], exclude: ['drafts'] };
    const out: Record<string, string> = filterInVault(FILES, ROOT, scope);
    assert.deepEqual(Object.keys(out).sort(), ['/vault/a.md', '/vault/drafts/keep.md']);
  });

  it('tolerates a trailing slash on the root', () => {
    const scope: VaultScope = { include: [], exclude: ['drafts'] };
    const out: Record<string, string> = filterInVault(FILES, '/vault/', scope);
    assert.deepEqual(Object.keys(out), ['/vault/a.md']);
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
    const scope: VaultScope = { include: ['drafts/keep.md'], exclude: ['drafts'] };
    assert.deepStrictEqual(
      filterChangeSet({ added: ['/vault/drafts/keep.md', '/vault/drafts/no.md'], changed: [], removed: [] }, '/vault', scope),
      { added: ['/vault/drafts/keep.md'], changed: [], removed: [] });
  });

  it('an empty set stays empty', () => {
    const scope: VaultScope = { include: [], exclude: ['drafts'] };
    const set: ChangeSet = { added: [], changed: [], removed: [] };
    assert.deepStrictEqual(filterChangeSet(set, '/vault', scope), set);
  });

});
