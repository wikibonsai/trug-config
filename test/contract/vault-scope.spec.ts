import assert from 'node:assert/strict';

import * as trug from '../../src/index';

interface ScopeCase {
  scope: trug.VaultScope;
  // the paths of PATHS that stay
  expected: string[];
}

interface ConfigFileCase {
  path: string;
  expected: boolean;
}

const ROOT: string = '/vault';

const PATHS: string[] = [
  'a.md',
  'config.toml',
  'drafts/b.md',
  'drafts/deep/c.md',
  'notes/d.tmp.md',
  'note1.md',
  'note12.md',
  '.hidden/e.md',
  'notes/node_modules/f.md',
];

const VISIBLE: string[] = PATHS.slice(0, 7);

describe('contract: every filter agrees on what is in the vault', () => {

  const testScope = (params: ScopeCase) => (): void => {
    const absolute = (paths: string[]): string[] => paths.map((path: string): string => `${ROOT}/${path}`);
    const toMap = (paths: string[]): Record<string, string> =>
      Object.fromEntries(paths.map((path: string): [string, string] => [path, `text of ${path}`]));
    const all: string[] = absolute(PATHS);
    const kept: string[] = absolute(params.expected);
    assert.deepStrictEqual({
      relative: PATHS.filter((path: string): boolean => trug.inVault(path, params.scope)),
      absolute: all.filter((path: string): boolean => trug.inVault(path, params.scope, ROOT)),
      files: trug.filterInVault(toMap(all), ROOT, params.scope),
      changes: trug.filterChangeSet({ added: all, changed: all, removed: all }, ROOT, params.scope),
    }, {
      relative: params.expected,
      absolute: kept,
      files: toMap(kept),
      changes: { added: kept, changed: kept, removed: kept },
    });
  };

  describe('success', () => {

    it('no scope keeps all but dot paths and node_modules', testScope({
      scope: { include: [], exclude: [] },
      expected: VISIBLE,
    }));

    it('an exact path', testScope({
      scope: { include: [], exclude: ['config.toml'] },
      expected: ['a.md', 'drafts/b.md', 'drafts/deep/c.md', 'notes/d.tmp.md', 'note1.md', 'note12.md'],
    }));

    it('a folder', testScope({
      scope: { include: [], exclude: ['drafts'] },
      expected: ['a.md', 'config.toml', 'notes/d.tmp.md', 'note1.md', 'note12.md'],
    }));

    it('a glob within a segment', testScope({
      scope: { include: [], exclude: ['*.md'] },
      expected: ['config.toml', 'drafts/b.md', 'drafts/deep/c.md', 'notes/d.tmp.md'],
    }));

    it('a glob across segments', testScope({
      scope: { include: [], exclude: ['drafts/**'] },
      expected: ['a.md', 'config.toml', 'notes/d.tmp.md', 'note1.md', 'note12.md'],
    }));

    it('a one char glob', testScope({
      scope: { include: [], exclude: ['note?.md'] },
      expected: ['a.md', 'config.toml', 'drafts/b.md', 'drafts/deep/c.md', 'notes/d.tmp.md', 'note12.md'],
    }));

    it('include wins over exclude', testScope({
      scope: { include: ['drafts/deep'], exclude: ['drafts'] },
      expected: ['a.md', 'config.toml', 'drafts/deep/c.md', 'notes/d.tmp.md', 'note1.md', 'note12.md'],
    }));

    it('the scope of the default config', testScope({
      scope: trug.getVaultScope(trug.DEFAULT_CONFIG),
      expected: ['a.md', 'drafts/b.md', 'drafts/deep/c.md', 'notes/d.tmp.md', 'note1.md', 'note12.md'],
    }));

  });

  describe('edge', () => {

    it('include cannot re-admit dot paths or node_modules', testScope({
      scope: { include: ['**', '.hidden', 'notes/node_modules'], exclude: [] },
      expected: VISIBLE,
    }));

    it('excluding everything keeps only what include names', testScope({
      scope: { include: ['a.md'], exclude: ['**'] },
      expected: ['a.md'],
    }));

    it('a pattern that matches nothing drops nothing', testScope({
      scope: { include: [], exclude: ['absent', 'draft', ''] },
      expected: VISIBLE,
    }));

    it('a backslash path matches a slash pattern', () => {
      const scope: trug.VaultScope = { include: [], exclude: ['drafts'] };
      assert.strictEqual(trug.inVault('C:\\vault\\drafts\\b.md', scope, 'C:\\vault'), false);
    });

  });

});

describe('contract: which files are config files', () => {

  const testConfigFile = (params: ConfigFileCase) => (): void => {
    assert.strictEqual(trug.isConfigFile(params.path), params.expected);
  };

  describe('success', () => {

    it('config.toml', testConfigFile({ path: '/vault/config.toml', expected: true }));

    it('config.yaml', testConfigFile({ path: '/vault/config.yaml', expected: true }));

    it('config.yml', testConfigFile({ path: '/vault/config.yml', expected: true }));

    it('t.doc.toml', testConfigFile({ path: '/vault/t.doc.toml', expected: true }));

    it('t.attr.toml', testConfigFile({ path: '/vault/t.attr.toml', expected: true }));

  });

  describe('edge', () => {

    it('a note', testConfigFile({ path: '/vault/config.md', expected: false }));

    it('a folder named like a config', testConfigFile({ path: '/vault/config.toml/a.md', expected: false }));

    it('a backslash path', testConfigFile({ path: 'C:\\vault\\t.doc.toml', expected: true }));

  });

});
