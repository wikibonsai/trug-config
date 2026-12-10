import assert from 'node:assert/strict';

import {
  getAttrEngine,
  getCamlFormat,
  getKnowtreeRoot,
  getVaultScope,
  getKnowtreeScope,
  getKnowtreeRoles,
  getBulletChar,
  getJotFormat,
  getHeaderFormat,
  readField,
  setField,
  readSubField,
  setSubField,
  readFieldBool,
  setFieldBool,
  readSubFieldBool,
  setSubFieldBool,
  readFieldNumber,
  setFieldNumber,
  readFieldList,
  setFieldList,
  ENGINES,
  CAML_SPACES,
  CAML_LISTS,
  MKDN_BULLETS,
  INDENT_KINDS,
} from '../../src/index';

import type { TrugConfig, ConfigObj, VaultScope } from '../../src/index';


describe('schema enum lists (single source; union types derive from these)', () => {

  it('expose the canonical option values', () => {
    assert.deepStrictEqual([...ENGINES], ['caml', 'yaml']);
    assert.deepStrictEqual([...CAML_SPACES], ['pretty', 'pad', 'none']);
    assert.deepStrictEqual([...CAML_LISTS], ['mkdn', 'comma']);
    assert.deepStrictEqual([...MKDN_BULLETS], ['dash', 'asterisk', 'plus', 'none']);
    assert.deepStrictEqual([...INDENT_KINDS], ['space', 'tab']);
  });

});

describe('accessors', () => {

  describe('getAttrEngine', () => {

    it('defaults to caml (absent / unknown)', () => {
      assert.strictEqual(getAttrEngine({}), 'caml');
      assert.strictEqual(getAttrEngine({ attr: { engine: 'json' as any } }), 'caml');
    });

    it('reads yaml when set', () => {
      assert.strictEqual(getAttrEngine({ attr: { engine: 'yaml' } }), 'yaml');
    });

  });

  describe('getCamlFormat', () => {

    it('defaults (pretty / prefix true / mkdn)', () => {
      assert.deepStrictEqual(getCamlFormat({}), { space: 'pretty', prefix: true, list: 'mkdn' });
    });

    it('reads set values ([attr.caml] nested)', () => {
      const config: TrugConfig = { attr: { caml: { space: 'pad', prefix: false, list: 'comma' } } };
      assert.deepStrictEqual(getCamlFormat(config), { space: 'pad', prefix: false, list: 'comma' });
    });

    it('enum-guards an invalid space back to pretty', () => {
      const loose: TrugConfig = { attr: { caml: { space: 'loose' as any } } };
      assert.strictEqual(getCamlFormat(loose).space, 'pretty');
    });

  });

  describe('getKnowtreeRoot', () => {

    it('defaults to i.root', () => {
      assert.strictEqual(getKnowtreeRoot({}), 'i.root');
    });

    it('reads the configured root', () => {
      assert.strictEqual(getKnowtreeRoot({ knowtree: { root: 'i.bonsai' } }), 'i.bonsai');
    });

  });

  describe('getVaultScope', () => {

    it('a config without `[vault]` reads an empty include and the default exclude list', () => {
      assert.deepStrictEqual(getVaultScope({}), {
        include: [],
        exclude: [
          '**/.*', '**/node_modules',
        ],
      });
    });

    it('an explicit exclude replaces the whole default list', () => {
      const listed: TrugConfig = { vault: { exclude: ['drafts'] } };
      const emptied: TrugConfig = { vault: { exclude: [] } };
      assert.deepStrictEqual(getVaultScope(listed), { include: [], exclude: ['drafts'] });
      assert.deepStrictEqual(getVaultScope(emptied), { include: [], exclude: [] });
    });

    interface ThrowCase {
      config: TrugConfig;
      message: RegExp;
    }

    const testThrows = (params: ThrowCase) => (): void => {
      assert.throws((): VaultScope => getVaultScope(params.config), params.message);
    };

    it('a non-list exclude throws, naming the key and the type it got', testThrows({
      config: { vault: { exclude: 'drafts' as any } },
      message: /^Error: \[vault\]\.exclude must be a list of patterns, got string$/,
    }));

    it('a non-list include throws, naming the key and the type it got', testThrows({
      config: { vault: { include: { a: 1 } as any } },
      message: /^Error: \[vault\]\.include must be a list of patterns, got object$/,
    }));

    it('a list containing a non-string item throws, naming the item and its type', testThrows({
      config: { vault: { include: ['keep.md'], exclude: ['drafts', 2 as any] } },
      message: /^Error: \[vault\]\.exclude must be a list of patterns, got number at index 1$/,
    }));

  });

  describe('getKnowtreeScope', () => {

    it('defaults to empty arrays', () => {
      assert.deepStrictEqual(getKnowtreeScope({}), { include: [], exclude: [] });
    });

    it('reads arrays', () => {
      const config: TrugConfig = { knowtree: { include: ['a', 'b'], exclude: ['x'] } };
      assert.deepStrictEqual(getKnowtreeScope(config), { include: ['a', 'b'], exclude: ['x'] });
    });

    interface ThrowCase {
      config: TrugConfig;
      message: RegExp;
    }

    const testThrows = (params: ThrowCase) => (): void => {
      assert.throws((): VaultScope => getKnowtreeScope(params.config), params.message);
    };

    it('a non-list exclude throws, naming the key and the type it got', testThrows({
      config: { knowtree: { exclude: 'i.draft' as any } },
      message: /^Error: \[knowtree\]\.exclude must be a list of patterns, got string$/,
    }));

    it('a non-list include throws, naming the key and the type it got', testThrows({
      config: { knowtree: { include: null as any } },
      message: /^Error: \[knowtree\]\.include must be a list of patterns, got null$/,
    }));

    it('a list containing a non-string item throws, naming the item and its type', testThrows({
      config: { knowtree: { include: ['i.a'], exclude: ['i.b', 2 as any] } },
      message: /^Error: \[knowtree\]\.exclude must be a list of patterns, got number at index 1$/,
    }));

  });

  describe('getKnowtreeRoles', () => {

    it('defaults to index/entry', () => {
      assert.deepStrictEqual(getKnowtreeRoles({}), { branch: 'index', leaf: 'entry' });
    });

    it('reads configured doctype names', () => {
      const config: TrugConfig = { knowtree: { roles: { branch: 'map', leaf: 'card' } } };
      assert.deepStrictEqual(getKnowtreeRoles(config), { branch: 'map', leaf: 'card' });
    });

    it('falls back per-role when one side is omitted', () => {
      assert.deepStrictEqual(
        getKnowtreeRoles({ knowtree: { roles: { branch: 'map' } } }),
        { branch: 'map', leaf: 'entry' },
      );
    });

  });

  describe('getBulletChar', () => {

    it('maps the lint bullet name to its char; defaults to dash', () => {
      assert.strictEqual(getBulletChar({}), '-');
      assert.strictEqual(getBulletChar({ lint: { mkdn_bullet: 'dash' } }), '-');
      assert.strictEqual(getBulletChar({ lint: { mkdn_bullet: 'asterisk' } }), '*');
      assert.strictEqual(getBulletChar({ lint: { mkdn_bullet: 'plus' } }), '+');
      assert.strictEqual(getBulletChar({ lint: { mkdn_bullet: 'none' } }), '');
    });

  });

  describe('getJotFormat', () => {

    it('defaults: target inbox, inbox _jot, no prefix, bullet from lint (dash), pad on', () => {
      assert.deepStrictEqual(
        getJotFormat({}),
        { target: 'inbox', inbox: '_jot', prefix: '', bullet: '-', pad: true },
      );
    });

    it('reads configured inbox + prefix; bullet=false drops the bullet; pad=false kept', () => {
      const config: TrugConfig = {
        jot: { inbox: 'scratch', prefix: 'jot:', bullet: false, pad: false },
      };
      assert.deepStrictEqual(
        getJotFormat(config),
        { target: 'inbox', inbox: 'scratch', prefix: 'jot:', bullet: '', pad: false },
      );
    });

    it('bullet=true uses the vault lint bullet; pad defaults on', () => {
      const config: TrugConfig = {
        jot: { prefix: '#jot', bullet: true },
        lint: { mkdn_bullet: 'asterisk' },
      };
      assert.deepStrictEqual(
        getJotFormat(config),
        { target: 'inbox', inbox: '_jot', prefix: '#jot', bullet: '*', pad: true },
      );
    });

    it('target daily-note is read (else defaults to inbox)', () => {
      assert.strictEqual(getJotFormat({ jot: { target: 'daily-note' } }).target, 'daily-note');
      assert.strictEqual(getJotFormat({ jot: { target: 'bogus' as never } }).target, 'inbox');
    });

  });

  describe('getHeaderFormat', () => {

    it('defaults to html-id', () => {
      assert.strictEqual(getHeaderFormat({}), 'html-id');
      assert.strictEqual(getHeaderFormat({ lint: { case_header: 'kebab-case' } }), 'html-id');
    });

    it('Title Case header preserves the markdown text', () => {
      assert.strictEqual(getHeaderFormat({ lint: { case_header: 'Title Case' } }), 'Markdown Text');
    });

  });

  describe('section field editors', () => {

    it('readField returns the value or empty string, coercing scalars', () => {
      assert.strictEqual(readField({ vault: { title: 'T' } }, 'vault', 'title'), 'T');
      assert.strictEqual(readField({ knowtree: { root: 2 } }, 'knowtree', 'root'), '2');
      assert.strictEqual(readField({}, 'vault', 'title'), '');
    });

    it('setField creates the section; empty prunes and leaves siblings', () => {
      const config: ConfigObj = {};
      setField(config, 'lint', 'mkdn_bullet', 'asterisk');
      assert.strictEqual(config.lint.mkdn_bullet, 'asterisk');
      const config2: ConfigObj = { attr: { engine: 'caml', caml: { space: 'pretty' } } };
      setField(config2, 'attr', 'engine', '');
      assert.strictEqual('engine' in config2.attr, false);
      assert.strictEqual(config2.attr.caml.space, 'pretty');
    });

    it('readSubField reads a nested [section.sub].key, coercing scalars, else empty string', () => {
      const named: TrugConfig = { knowtree: { roles: { branch: 'map' } } };
      const numbered: TrugConfig = { knowtree: { roles: { branch: 2 as any } } };
      const empty: TrugConfig = { knowtree: { roles: {} } };
      assert.strictEqual(readSubField(named, 'knowtree', 'roles', 'branch'), 'map');
      assert.strictEqual(readSubField(numbered, 'knowtree', 'roles', 'branch'), '2');
      assert.strictEqual(readSubField(empty, 'knowtree', 'roles', 'branch'), '');
      assert.strictEqual(readSubField({ knowtree: {} }, 'knowtree', 'roles', 'branch'), '');
      assert.strictEqual(readSubField({}, 'knowtree', 'roles', 'branch'), '');
    });

    it('setSubField creates the nested section; empty prunes key and emptied sub-table', () => {
      const config: ConfigObj = {};
      setSubField(config, 'knowtree', 'roles', 'branch', 'map');
      assert.strictEqual(config.knowtree.roles.branch, 'map');
      // a sibling key in the same sub-table survives a prune of its neighbor
      setSubField(config, 'knowtree', 'roles', 'leaf', 'card');
      setSubField(config, 'knowtree', 'roles', 'branch', '');
      assert.strictEqual('branch' in config.knowtree.roles, false);
      assert.strictEqual(config.knowtree.roles.leaf, 'card');
      // emptying the last key prunes the sub-table, but leaves the section (e.g. knowtree.root)
      const config2: ConfigObj = { knowtree: { root: 'i.root', roles: { branch: 'index' } } };
      setSubField(config2, 'knowtree', 'roles', 'branch', '');
      assert.strictEqual('roles' in config2.knowtree, false);
      assert.strictEqual(config2.knowtree.root, 'i.root');
    });

    it('readFieldBool / setFieldBool preserve real booleans', () => {
      assert.strictEqual(readFieldBool({ jot: { bullet: false } }, 'jot', 'bullet', true), false);
      assert.strictEqual(readFieldBool({ jot: {} }, 'jot', 'bullet', true), true);
      const config: ConfigObj = {};
      setFieldBool(config, 'jot', 'bullet', false);
      assert.strictEqual(config.jot.bullet, false);
    });

    it('readSubFieldBool / setSubFieldBool preserve real booleans on a nested sub-table', () => {
      const off: TrugConfig = { attr: { caml: { prefix: false } } };
      const unset: TrugConfig = { attr: { caml: {} } };
      assert.strictEqual(readSubFieldBool(off, 'attr', 'caml', 'prefix', true), false);
      assert.strictEqual(readSubFieldBool(unset, 'attr', 'caml', 'prefix', true), true);
      assert.strictEqual(readSubFieldBool({ attr: {} }, 'attr', 'caml', 'prefix', true), true);
      assert.strictEqual(readSubFieldBool({}, 'attr', 'caml', 'prefix', true), true);
      const config: ConfigObj = {};
      setSubFieldBool(config, 'attr', 'caml', 'prefix', false);
      assert.strictEqual(config.attr.caml.prefix, false);
    });

    it('readFieldNumber / setFieldNumber preserve numbers, fall back on non-numeric', () => {
      const four: TrugConfig = { lint: { indent_size: 4 } };
      const text: TrugConfig = { lint: { indent_size: 'x' as any } };
      assert.strictEqual(readFieldNumber(four, 'lint', 'indent_size', 2), 4);
      assert.strictEqual(readFieldNumber(text, 'lint', 'indent_size', 2), 2);
      const config: ConfigObj = {};
      setFieldNumber(config, 'lint', 'indent_size', 3);
      assert.strictEqual(config.lint.indent_size, 3);
    });

    it('readFieldList reads string arrays, [] when absent, drops non-strings', () => {
      const two: TrugConfig = { vault: { exclude: ['a', 'b'] } };
      assert.deepStrictEqual(readFieldList(two, 'vault', 'exclude'), ['a', 'b']);
      assert.deepStrictEqual(readFieldList({}, 'vault', 'exclude'), []);
      const mixed: TrugConfig = { vault: { exclude: ['a', 3 as any] } };
      assert.deepStrictEqual(readFieldList(mixed, 'vault', 'exclude'), ['a']);
    });

    it('setFieldList writes a trimmed array, dropping blanks', () => {
      const config: ConfigObj = {};
      setFieldList(config, 'vault', 'exclude', [' drafts ', '', 'secret.md']);
      assert.deepStrictEqual(config.vault.exclude, ['drafts', 'secret.md']);
    });

    it('setFieldList with an all-blank/empty list prunes the key (clean config)', () => {
      const config: ConfigObj = { vault: { exclude: ['x'], name: 'v' } };
      setFieldList(config, 'vault', 'exclude', ['  ', '']);
      assert.strictEqual('exclude' in config.vault, false);
      assert.strictEqual(config.vault.name, 'v');   // sibling keys untouched
    });

  });

});
