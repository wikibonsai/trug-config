import assert from 'node:assert/strict';

import * as trug from '../../src/index';

interface Reading {
  engine: trug.AttrEngine;
  caml: trug.CamlFormat;
  root: string;
  semtreeScope: trug.VaultScope;
  vaultScope: trug.VaultScope;
  roles: { branch: string; leaf: string };
  bullet: string;
  jot: trug.JotFormat;
  header: 'html-id' | 'Markdown Text';
}

interface ReadCase {
  config: trug.ConfigObj;
  // what differs from FALLBACK
  expected: Partial<Reading>;
}

// what a config that sets nothing reads as
const FALLBACK: Reading = {
  engine: 'caml',
  caml: { space: 'pretty', prefix: true, list: 'mkdn' },
  root: 'i.root',
  semtreeScope: { include: [], exclude: [] },
  vaultScope: { include: [], exclude: [] },
  roles: { branch: 'index', leaf: 'entry' },
  bullet: '-',
  jot: { target: 'inbox', inbox: '_jot', prefix: '', bullet: '-', pad: true },
  header: 'html-id',
};

function readAll(config: trug.TrugConfig): Reading {
  return {
    engine: trug.getAttrEngine(config),
    caml: trug.getCamlFormat(config),
    root: trug.getSemtreeRoot(config),
    semtreeScope: trug.getSemtreeScope(config),
    vaultScope: trug.getVaultScope(config),
    roles: trug.getSemtreeRoles(config),
    bullet: trug.getBulletChar(config),
    jot: trug.getJotFormat(config),
    header: trug.getHeaderFormat(config),
  };
}

describe('contract: typed reads over a config', () => {

  const testRead = (params: ReadCase) => (): void => {
    assert.deepStrictEqual(readAll(params.config), { ...FALLBACK, ...params.expected });
  };

  describe('success', () => {

    it('the default config', testRead({
      config: trug.DEFAULT_CONFIG,
      expected: {
        vaultScope: { include: [], exclude: ['config.toml', 't.doc.toml', 't.attr.toml'] },
        jot: { target: 'inbox', inbox: '_jot', prefix: 'jot:', bullet: '-', pad: true },
      },
    }));

    it('a config with every read field set', testRead({
      config: {
        vault: { include: ['a.md'], exclude: ['b'] },
        semtree: { root: 'i.bonsai', include: ['i.a'], exclude: ['i.b'], roles: { branch: 'map', leaf: 'card' } },
        attr: { engine: 'yaml', caml: { space: 'none', prefix: false, list: 'comma' } },
        lint: { mkdn_bullet: 'asterisk', case_header: 'Title Case' },
        jot: { target: 'daily-note', inbox: 'scratch', prefix: '#jot', bullet: true, pad: false },
      },
      expected: {
        engine: 'yaml',
        caml: { space: 'none', prefix: false, list: 'comma' },
        root: 'i.bonsai',
        semtreeScope: { include: ['i.a'], exclude: ['i.b'] },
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
      config: { vault: {}, semtree: { roles: {} }, attr: { caml: {} }, lint: {}, jot: {} },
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

    it('a scope that is not a list reads as empty', testRead({
      config: { vault: { include: 'a.md', exclude: 2 }, semtree: { include: 'i.a', exclude: 2 } },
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

});
