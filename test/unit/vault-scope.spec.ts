import assert from 'node:assert/strict';

import { inVault, compileVaultScope } from '../../src/lib/vault-scope';
import type { VaultGate, VaultScope } from '../../src/lib/vault-scope';

interface PatternCase {
  pattern: string;
  path: string;
  matched: boolean;
}

describe('inVault; exclude patterns', () => {

  const testPattern = (params: PatternCase) => (): void => {
    const kept: boolean = inVault(params.path, { include: [], exclude: [params.pattern] });
    assert.strictEqual(kept, !params.matched);
  };

  it('a bare name matches at any depth, as in gitignore', testPattern({
    pattern: 'drafts',
    path: 'notes/drafts/a.md',
    matched: true,
  }));

  it('a `**/` lead reaches any depth', testPattern({
    pattern: '**/drafts',
    path: 'notes/drafts/a.md',
    matched: true,
  }));

  it('a slash in the middle places the pattern, so it still matches from the root', testPattern({
    pattern: 'notes/drafts',
    path: 'notes/drafts/a.md',
    matched: true,
  }));

  it('a leading slash anchors the pattern to the vault root', testPattern({
    pattern: '/drafts',
    path: 'notes/drafts/a.md',
    matched: false,
  }));

  it('a `./` lead anchors the pattern to the vault root too', testPattern({
    pattern: './drafts',
    path: 'notes/drafts/a.md',
    matched: false,
  }));

  it('patterns are case sensitive', testPattern({
    pattern: 'Drafts',
    path: 'drafts/a.md',
    matched: false,
  }));

  it('a trailing `**` matches every depth', testPattern({
    pattern: 'a/**',
    path: 'a/b/c.md',
    matched: true,
  }));

  it('a middle `**` matches zero folders', testPattern({
    pattern: 'a/**/c.md',
    path: 'a/c.md',
    matched: true,
  }));

  it('regex characters in a glob are literal', testPattern({
    pattern: 'a+*.md',
    path: 'ab.md',
    matched: false,
  }));

  it('a dot in a glob is literal', testPattern({
    pattern: '*.md',
    path: 'axmd',
    matched: false,
  }));

  it('a leading `**/` keeps the folder boundary: `**/a.md` misses `xa.md`', testPattern({
    pattern: '**/a.md',
    path: 'xa.md',
    matched: false,
  }));

  it('a glob that matches a folder covers the files inside it', testPattern({
    pattern: 'draft*',
    path: 'drafts/a.md',
    matched: true,
  }));

  it('a pattern may lead with `./`', testPattern({
    pattern: './drafts',
    path: 'drafts/a.md',
    matched: true,
  }));

  it('an empty pattern matches nothing', testPattern({
    pattern: '',
    path: 'a.md',
    matched: false,
  }));

});

describe('compileVaultScope; a folder the walk may enter', () => {

  interface FolderCase {
    scope: VaultScope;
    root?: string;
    folder: string;
    entered: boolean;
  }

  const testFolder = (params: FolderCase) => (): void => {
    const gate: VaultGate = compileVaultScope(params.scope, params.root);
    assert.strictEqual(gate.folder(params.folder), params.entered);
  };

  // success

  it('a folder no pattern names is entered', testFolder({
    scope: { include: [], exclude: ['*.md'] },
    folder: 'drafts',
    entered: true,
  }));

  it('an excluded folder is not entered', testFolder({
    scope: { include: [], exclude: ['drafts'] },
    folder: 'drafts',
    entered: false,
  }));

  it('a glob that matches the folder name keeps it out', testFolder({
    scope: { include: [], exclude: ['draft*'] },
    folder: 'drafts',
    entered: false,
  }));

  it('a folder under an excluded folder is not entered', testFolder({
    scope: { include: [], exclude: ['drafts'] },
    folder: 'drafts/deep',
    entered: false,
  }));

  it('an absolute folder path is judged relative to the root', testFolder({
    scope: { include: [], exclude: ['drafts'] },
    root: '/vault',
    folder: '/vault/drafts',
    entered: false,
  }));

  // edge

  it('`drafts/**` names the files inside, so the folder itself is entered', testFolder({
    scope: { include: [], exclude: ['drafts/**'] },
    folder: 'drafts',
    entered: true,
  }));

  it('include re-admits a folder an exclude glob dropped', testFolder({
    scope: { include: ['drafts'], exclude: ['dr*'] },
    folder: 'drafts',
    entered: true,
  }));

  it('`.tendr` is never entered, whatever include says', testFolder({
    scope: { include: ['**', '.tendr'], exclude: [] },
    folder: 'sub/.tendr',
    entered: false,
  }));

  it('the file and folder judgments agree on what `drafts/**` covers', () => {
    const gate: VaultGate = compileVaultScope({ include: [], exclude: ['drafts/**'] });
    assert.strictEqual(gate.folder('drafts'), true);
    assert.strictEqual(gate.file('drafts/a.md'), false);
  });

  // failure

  it('an empty folder path throws', () => {
    const gate: VaultGate = compileVaultScope({ include: [], exclude: [] });
    assert.throws((): boolean => gate.folder(''), /path must not be empty/);
  });

  it('a folder above the root throws', () => {
    const gate: VaultGate = compileVaultScope({ include: [], exclude: [] }, '/vault');
    assert.throws((): boolean => gate.folder('/vault/../other'), RangeError);
  });

});
