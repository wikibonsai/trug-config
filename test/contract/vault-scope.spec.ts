import assert from 'node:assert/strict';

import * as trug from '../../src/index';

interface ScopeCase {
  scope: trug.VaultScope;
  /** the paths of PATHS that stay */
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
  '.tendr/g.md',
];

/** every path but `.tendr`, which no scope admits */
const OPEN: string[] = PATHS.slice(0, 9);

describe('contract: every filter agrees on what is in the vault', () => {

  const absolute = (paths: string[]): string[] => paths.map((path: string): string => `${ROOT}/${path}`);
  const toMap = (paths: string[]): Record<string, string> =>
    Object.fromEntries(paths.map((path: string): [string, string] => [path, `text of ${path}`]));

  const testScope = (params: ScopeCase) => (): void => {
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

    it('no scope keeps every path but `.tendr`', testScope({
      scope: { include: [], exclude: [] },
      expected: OPEN,
    }));

    it('an exact path', testScope({
      scope: { include: [], exclude: ['config.toml'] },
      expected: [
        'a.md', 'drafts/b.md', 'drafts/deep/c.md', 'notes/d.tmp.md', 'note1.md', 'note12.md',
        '.hidden/e.md', 'notes/node_modules/f.md',
      ],
    }));

    it('a folder', testScope({
      scope: { include: [], exclude: ['drafts'] },
      expected: [
        'a.md', 'config.toml', 'notes/d.tmp.md', 'note1.md', 'note12.md',
        '.hidden/e.md', 'notes/node_modules/f.md',
      ],
    }));

    it('a name matches at any depth, as in gitignore', testScope({
      scope: { include: [], exclude: ['node_modules'] },
      expected: [
        'a.md', 'config.toml', 'drafts/b.md', 'drafts/deep/c.md', 'notes/d.tmp.md', 'note1.md',
        'note12.md', '.hidden/e.md',
      ],
    }));

    it('a `**/` lead reaches any depth', testScope({
      scope: { include: [], exclude: ['**/node_modules'] },
      expected: [
        'a.md', 'config.toml', 'drafts/b.md', 'drafts/deep/c.md', 'notes/d.tmp.md', 'note1.md',
        'note12.md', '.hidden/e.md',
      ],
    }));

    it('a glob matches at any depth, as in gitignore', testScope({
      scope: { include: [], exclude: ['*.md'] },
      expected: ['config.toml'],
    }));

    it('a `**/` glob matches at any depth', testScope({
      scope: { include: [], exclude: ['**/*.md'] },
      expected: ['config.toml'],
    }));

    it('an anchored glob matches at the root only', testScope({
      scope: { include: [], exclude: ['/*.md'] },
      expected: [
        'config.toml', 'drafts/b.md', 'drafts/deep/c.md', 'notes/d.tmp.md',
        '.hidden/e.md', 'notes/node_modules/f.md',
      ],
    }));

    it('a glob across segments', testScope({
      scope: { include: [], exclude: ['drafts/**'] },
      expected: [
        'a.md', 'config.toml', 'notes/d.tmp.md', 'note1.md', 'note12.md',
        '.hidden/e.md', 'notes/node_modules/f.md',
      ],
    }));

    it('a one char glob', testScope({
      scope: { include: [], exclude: ['note?.md'] },
      expected: [
        'a.md', 'config.toml', 'drafts/b.md', 'drafts/deep/c.md', 'notes/d.tmp.md', 'note12.md',
        '.hidden/e.md', 'notes/node_modules/f.md',
      ],
    }));

    it('include wins over an exclude that matched the same entry', testScope({
      scope: { include: ['drafts/deep'], exclude: ['drafts/*'] },
      expected: [
        'a.md', 'config.toml', 'drafts/deep/c.md', 'notes/d.tmp.md', 'note1.md', 'note12.md',
        '.hidden/e.md', 'notes/node_modules/f.md',
      ],
    }));

    it('the scope of the default config', testScope({
      scope: trug.getVaultScope(trug.DEFAULT_CONFIG),
      expected: [
        'a.md', 'config.toml', 'drafts/b.md', 'drafts/deep/c.md', 'notes/d.tmp.md', 'note1.md', 'note12.md',
      ],
    }));

  });

  describe('edge', () => {

    it('include cannot re-admit `.tendr`', testScope({
      scope: { include: ['**', '.tendr'], exclude: [] },
      expected: OPEN,
    }));

    it('include cannot re-admit a file under an excluded folder', testScope({
      scope: { include: ['drafts/deep/c.md'], exclude: ['drafts'] },
      expected: [
        'a.md', 'config.toml', 'notes/d.tmp.md', 'note1.md', 'note12.md',
        '.hidden/e.md', 'notes/node_modules/f.md',
      ],
    }));

    it('excluding everything keeps only what include names', testScope({
      scope: { include: ['a.md'], exclude: ['**'] },
      expected: ['a.md'],
    }));

    it('a pattern that matches nothing drops nothing', testScope({
      scope: { include: [], exclude: ['absent', 'draft', ''] },
      expected: OPEN,
    }));

    it('a backslash path matches a slash pattern', () => {
      const scope: trug.VaultScope = { include: [], exclude: ['drafts'] };
      assert.strictEqual(trug.inVault('C:\\vault\\drafts\\b.md', scope, 'C:\\vault'), false);
    });

  });

  describe('failure', () => {

    it('a path that climbs above the root throws in every filter', () => {
      const scope: trug.VaultScope = { include: [], exclude: [] };
      const climb: string = `${ROOT}/../a.md`;
      const set: trug.ChangeSet = { added: [climb], changed: [], removed: [] };
      assert.throws((): boolean => trug.inVault(climb, scope, ROOT), RangeError);
      assert.throws(
        (): Record<string, string> => trug.filterInVault(toMap([climb]), ROOT, scope),
        RangeError,
      );
      assert.throws((): trug.ChangeSet => trug.filterChangeSet(set, ROOT, scope), RangeError);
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
