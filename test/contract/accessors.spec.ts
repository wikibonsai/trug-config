import assert from 'node:assert/strict';

import * as trug from '../../src/index';

interface Reading {
  engine: trug.AttrEngine;
  caml: trug.CamlFormat;
  root: string;
  knowtreeScope: trug.VaultScope;
  vaultScope: trug.VaultScope;
  roles: { branch: string; leaf: string };
  bullet: string;
  jot: trug.JotFormat;
  header: 'html-id' | 'Markdown Text';
}

interface ReadCase {
  config: trug.ConfigObj;
  /** what differs from FALLBACK */
  expected: Partial<Reading>;
}

interface ThrowCase {
  config: trug.ConfigObj;
  message: RegExp;
}

/** the default `[vault].exclude` list: a config that sets no `exclude` key reads it */
const DEFAULT_EXCLUDE: string[] = [
  '**/.*', '**/node_modules',
];

/** what a config that sets nothing reads as */
const FALLBACK: Reading = {
  engine: 'caml',
  caml: { space: 'pretty', prefix: true, list: 'mkdn' },
  root: 'i.root',
  knowtreeScope: { include: [], exclude: [] },
  vaultScope: { include: [], exclude: DEFAULT_EXCLUDE },
  roles: { branch: 'index', leaf: 'entry' },
  bullet: '-',
  jot: { target: 'inbox', inbox: '_jot', prefix: '', bullet: '-', pad: true },
  header: 'html-id',
};

function readAll(config: trug.TrugConfig): Reading {
  return {
    engine: trug.getAttrEngine(config),
    caml: trug.getCamlFormat(config),
    root: trug.getKnowtreeRoot(config),
    knowtreeScope: trug.getKnowtreeScope(config),
    vaultScope: trug.getVaultScope(config),
    roles: trug.getKnowtreeRoles(config),
    bullet: trug.getBulletChar(config),
    jot: trug.getJotFormat(config),
    header: trug.getHeaderFormat(config),
  };
}

describe('contract: typed reads over a config', () => {

  const testRead = (params: ReadCase) => (): void => {
    assert.deepStrictEqual(readAll(params.config), { ...FALLBACK, ...params.expected });
  };

  const testThrows = (params: ThrowCase) => (): void => {
    assert.throws((): Reading => readAll(params.config), params.message);
  };

  describe('happy path', () => {

    it('the default config reads as the fallbacks, with its own jot prefix', testRead({
      config: trug.DEFAULT_CONFIG,
      expected: {
        vaultScope: { include: [], exclude: DEFAULT_EXCLUDE },
        jot: { target: 'inbox', inbox: '_jot', prefix: 'jot:', bullet: '-', pad: true },
      },
    }));

    it('an explicit empty exclude replaces the default list', testRead({
      config: { vault: { exclude: [] } },
      expected: {
        vaultScope: { include: [], exclude: [] },
      },
    }));

    it('a config with every read field set reads each one', testRead({
      config: {
        vault: { include: ['a.md'], exclude: ['b'] },
        knowtree: {
          root: 'i.bonsai',
          include: ['i.a'],
          exclude: ['i.b'],
          roles: { branch: 'map', leaf: 'card' },
        },
        attr: { engine: 'yaml', caml: { space: 'none', prefix: false, list: 'comma' } },
        lint: { mkdn_bullet: 'asterisk', case_header: 'Title Case' },
        jot: { target: 'daily-note', inbox: 'scratch', prefix: '#jot', bullet: true, pad: false },
      },
      expected: {
        engine: 'yaml',
        caml: { space: 'none', prefix: false, list: 'comma' },
        root: 'i.bonsai',
        knowtreeScope: { include: ['i.a'], exclude: ['i.b'] },
        vaultScope: { include: ['a.md'], exclude: ['b'] },
        roles: { branch: 'map', leaf: 'card' },
        bullet: '*',
        jot: { target: 'daily-note', inbox: 'scratch', prefix: '#jot', bullet: '*', pad: false },
        header: 'Markdown Text',
      },
    }));

  });

  describe('edge', () => {

    it('an empty config reads as the fallbacks', testRead({ config: {}, expected: {} }));

    it('empty sections read as the fallbacks', testRead({
      config: { vault: {}, knowtree: { roles: {} }, attr: { caml: {} }, lint: {}, jot: {} },
      expected: {},
    }));

    it('sections left empty in yaml, so null, read as the fallbacks', testRead({
      config: trug.loadConfigFromString(
        'vault:\n'
      + 'knowtree:\n'
      + 'attr:\n'
      + 'lint:\n'
      + 'jot:\n',
        '.yaml',
      ),
      expected: {},
    }));

    it('empty text for the root, the roles and the jot inbox reads as the fallbacks', testRead({
      config: { knowtree: { root: '', roles: { branch: '', leaf: '' } }, jot: { inbox: '' } },
      expected: {},
    }));

    it('values outside the allowed ones read as the fallbacks', testRead({
      config: {
        attr: { engine: 'json', caml: { space: 'loose', list: 'bullets' } },
        lint: { mkdn_bullet: 'arrow', case_header: 'INVALID' },
        jot: { target: 'outbox' },
      },
      expected: {},
    }));

    it('bullet "none" also empties the jot bullet', testRead({
      config: { lint: { mkdn_bullet: 'none' } },
      expected: { bullet: '', jot: { ...FALLBACK.jot, bullet: '' } },
    }));

    it('jot.bullet off leaves the lint bullet alone', testRead({
      config: { lint: { mkdn_bullet: 'plus' }, jot: { bullet: false } },
      expected: { bullet: '+', jot: { ...FALLBACK.jot, bullet: '' } },
    }));

  });

  describe('error', () => {

    it('a vault include that is not a list throws, naming the key and the type', testThrows({
      config: { vault: { include: 'a.md' } },
      message: /^Error: \[vault\]\.include must be a list of patterns, got string$/,
    }));

    it('a vault exclude that is not a list throws, naming the key and the type', testThrows({
      config: { vault: { exclude: 'drafts' } },
      message: /^Error: \[vault\]\.exclude must be a list of patterns, got string$/,
    }));

    it('a vault exclude left empty in yaml, so null, throws, naming null', testThrows({
      config: trug.loadConfigFromString(
        'vault:\n'
      + '  exclude:\n',
        '.yaml',
      ),
      message: /^Error: \[vault\]\.exclude must be a list of patterns, got null$/,
    }));

    it('a vault include list containing a non-string throws, naming the item', testThrows({
      config: { vault: { include: ['a.md', 2] } },
      message: /^Error: \[vault\]\.include must be a list of patterns, got number at index 1$/,
    }));

    it('a vault exclude list containing a non-string throws, naming the item', testThrows({
      config: { vault: { exclude: ['drafts', true] } },
      message: /^Error: \[vault\]\.exclude must be a list of patterns, got boolean at index 1$/,
    }));

    it('a knowtree include that is not a list throws, naming the key and the type', testThrows({
      config: { knowtree: { include: 'i.a' } },
      message: /^Error: \[knowtree\]\.include must be a list of patterns, got string$/,
    }));

    it('a knowtree exclude that is not a list throws, naming the key and the type', testThrows({
      config: { knowtree: { exclude: 'i.b' } },
      message: /^Error: \[knowtree\]\.exclude must be a list of patterns, got string$/,
    }));

    it('a knowtree include list containing a non-string throws, naming the item', testThrows({
      config: { knowtree: { include: ['i.a', 2] } },
      message: /^Error: \[knowtree\]\.include must be a list of patterns, got number at index 1$/,
    }));

    it('a knowtree exclude list containing a non-string throws, naming the item', testThrows({
      config: { knowtree: { exclude: ['i.a', 2] } },
      message: /^Error: \[knowtree\]\.exclude must be a list of patterns, got number at index 1$/,
    }));

  });

});
