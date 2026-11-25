import assert from 'node:assert/strict';

import { inVault } from '../../src/lib/vault-scope';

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
