import assert from 'node:assert/strict';

import * as trug from '../../src/index';

interface ScopeCase {
  scope: trug.VaultScope;
  /** the paths of PATHS that stay */
  expected: string[];
}

interface FolderCase {
  scope: trug.VaultScope;
  path: string;
  expected: boolean;
}

interface FolderErrorCase {
  path: string;
  error: RegExp;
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

  const absolute = (paths: string[]): string[] =>
    paths.map((path: string): string => `${ROOT}/${path}`);
  const toMap = (paths: string[]): Record<string, string> =>
    Object.fromEntries(paths.map((path: string): [string, string] => [path, `text of ${path}`]));

  const testScope = (params: ScopeCase) => (): void => {
    const all: string[] = absolute(PATHS);
    const kept: string[] = absolute(params.expected);
    const gate: trug.VaultGate = trug.compileVaultScope(params.scope, ROOT);
    assert.deepStrictEqual({
      relative: PATHS.filter((path: string): boolean => trug.inVault(path, params.scope)),
      absolute: all.filter((path: string): boolean => trug.inVault(path, params.scope, ROOT)),
      gate: all.filter((path: string): boolean => gate.file(path)),
      files: trug.filterInVault(toMap(all), ROOT, params.scope),
      changes: trug.filterChangeSet({ added: all, changed: all, removed: all }, ROOT, params.scope),
    }, {
      relative: params.expected,
      absolute: kept,
      gate: kept,
      files: toMap(kept),
      changes: { added: kept, changed: kept, removed: kept },
    });
  };

  describe('happy path', () => {

    it('no scope keeps every path but `.tendr`', testScope({
      scope: { include: [], exclude: [] },
      expected: OPEN,
    }));

    it('an exact path drops that file', testScope({
      scope: { include: [], exclude: ['config.toml'] },
      expected: [
        'a.md', 'drafts/b.md', 'drafts/deep/c.md', 'notes/d.tmp.md', 'note1.md', 'note12.md',
        '.hidden/e.md', 'notes/node_modules/f.md',
      ],
    }));

    it('a folder drops everything under it', testScope({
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

    it('a `drafts/**` glob drops everything under the folder', testScope({
      scope: { include: [], exclude: ['drafts/**'] },
      expected: [
        'a.md', 'config.toml', 'notes/d.tmp.md', 'note1.md', 'note12.md',
        '.hidden/e.md', 'notes/node_modules/f.md',
      ],
    }));

    it('a `?` glob matches one char', testScope({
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

    it('the default config\'s scope drops dot paths and node_modules', testScope({
      scope: trug.getVaultScope(trug.DEFAULT_CONFIG),
      expected: [
        'a.md', 'config.toml', 'drafts/b.md', 'drafts/deep/c.md', 'notes/d.tmp.md', 'note1.md',
        'note12.md',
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

  describe('error', () => {

    it('a path that climbs above the root throws in every filter', () => {
      const scope: trug.VaultScope = { include: [], exclude: [] };
      const climb: string = `${ROOT}/../a.md`;
      const set: trug.ChangeSet = { added: [climb], changed: [], removed: [] };
      assert.throws((): boolean => trug.inVault(climb, scope, ROOT), RangeError);
      assert.throws((): boolean => trug.compileVaultScope(scope, ROOT).file(climb), RangeError);
      assert.throws(
        (): Record<string, string> => trug.filterInVault(toMap([climb]), ROOT, scope),
        RangeError,
      );
      assert.throws((): trug.ChangeSet => trug.filterChangeSet(set, ROOT, scope), RangeError);
    });

    it('an empty path throws in every filter, naming it', () => {
      const scope: trug.VaultScope = { include: [], exclude: [] };
      const set: trug.ChangeSet = { added: [''], changed: [], removed: [] };
      const error: RegExp = /^TypeError: vault scope: path must not be empty: ""$/;
      assert.throws((): boolean => trug.inVault('', scope, ROOT), error);
      assert.throws((): boolean => trug.compileVaultScope(scope, ROOT).file(''), error);
      assert.throws(
        (): Record<string, string> => trug.filterInVault(toMap(['']), ROOT, scope),
        error,
      );
      assert.throws((): trug.ChangeSet => trug.filterChangeSet(set, ROOT, scope), error);
    });

  });

});

describe('contract: a walk enters only the folders in the vault', () => {

  const NONE: trug.VaultScope = { include: [], exclude: [] };

  const testFolder = (params: FolderCase) => (): void => {
    const gate: trug.VaultGate = trug.compileVaultScope(params.scope, ROOT);
    assert.strictEqual(gate.folder(params.path), params.expected);
  };

  const testFolderError = (params: FolderErrorCase) => (): void => {
    const gate: trug.VaultGate = trug.compileVaultScope(NONE, ROOT);
    assert.throws((): boolean => gate.folder(params.path), params.error);
  };

  describe('happy path', () => {

    it('a folder no pattern names is entered', testFolder({
      scope: { include: [], exclude: ['drafts'] },
      path: `${ROOT}/notes`,
      expected: true,
    }));

    it('an excluded folder is not entered', testFolder({
      scope: { include: [], exclude: ['drafts'] },
      path: `${ROOT}/drafts`,
      expected: false,
    }));

  });

  describe('edge', () => {

    it('a folder under an excluded folder is not entered', testFolder({
      scope: { include: [], exclude: ['drafts'] },
      path: `${ROOT}/drafts/deep`,
      expected: false,
    }));

    it('a `drafts/**` glob names the files inside, so the folder itself is entered', testFolder({
      scope: { include: [], exclude: ['drafts/**'] },
      path: `${ROOT}/drafts`,
      expected: true,
    }));

    it('a pattern with a trailing slash keeps the folder out', testFolder({
      scope: { include: [], exclude: ['drafts/'] },
      path: `${ROOT}/drafts`,
      expected: false,
    }));

    it('a trailing slash on the folder path names the same folder', testFolder({
      scope: { include: [], exclude: ['drafts'] },
      path: `${ROOT}/drafts/`,
      expected: false,
    }));

    it('a vault relative folder path is judged against the root', testFolder({
      scope: { include: [], exclude: ['drafts'] },
      path: 'drafts',
      expected: false,
    }));

    it('include re-admits a folder an exclude glob dropped', testFolder({
      scope: { include: ['drafts'], exclude: ['**'] },
      path: `${ROOT}/drafts`,
      expected: true,
    }));

    it('a `.tendr` folder is never entered, whatever include says', testFolder({
      scope: { include: ['.tendr'], exclude: [] },
      path: `${ROOT}/notes/.tendr`,
      expected: false,
    }));

  });

  describe('error', () => {

    it('an empty folder path throws, naming it', testFolderError({
      path: '',
      error: /^TypeError: vault scope: path must not be empty: ""$/,
    }));

    it('a folder above the root throws', testFolderError({
      path: `${ROOT}/../x`,
      error: /^RangeError: /,
    }));

  });

});

describe('contract: which files are config files', () => {

  const testConfigFile = (params: ConfigFileCase) => (): void => {
    assert.strictEqual(trug.isConfigFile(params.path), params.expected);
  };

  describe('happy path', () => {

    it('config.toml is a config file', testConfigFile({
      path: '/vault/config.toml',
      expected: true,
    }));

    it('config.yaml is a config file', testConfigFile({
      path: '/vault/config.yaml',
      expected: true,
    }));

    it('config.yml is a config file', testConfigFile({
      path: '/vault/config.yml',
      expected: true,
    }));

    it('the t.doc.toml type manifest is a config file', testConfigFile({
      path: '/vault/t.doc.toml',
      expected: true,
    }));

    it('the t.attr.toml type manifest is a config file', testConfigFile({
      path: '/vault/t.attr.toml',
      expected: true,
    }));

  });

  describe('edge', () => {

    it('a note named config is not a config file', testConfigFile({
      path: '/vault/config.md',
      expected: false,
    }));

    it('a file in a folder named like a config is not one', testConfigFile({
      path: '/vault/config.toml/a.md',
      expected: false,
    }));

    it('a backslash path is judged by its filename', testConfigFile({
      path: 'C:\\vault\\t.doc.toml',
      expected: true,
    }));

  });

});
