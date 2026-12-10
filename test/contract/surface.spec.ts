import assert from 'node:assert/strict';

import * as trug from '../../src/index';

/** each group as listed in the readme */
const SURFACE: Record<string, Record<string, string>> = {
  'load': {
    loadConfig: 'function',
    loadConfigFromString: 'function',
  },
  'save': {
    dumpConfigToString: 'function',
    patchConfigString: 'function',
  },
  'check': {
    check: 'function',
    validateFormatValues: 'function',
  },
  'registry': {
    parseRegistry: 'function',
  },
  'accessors': {
    getAttrEngine: 'function',
    getCamlFormat: 'function',
    getKnowtreeRoot: 'function',
    getKnowtreeScope: 'function',
    getVaultScope: 'function',
    getKnowtreeRoles: 'function',
    getBulletChar: 'function',
    getJotFormat: 'function',
    getHeaderFormat: 'function',
  },
  'field editors': {
    readField: 'function',
    setField: 'function',
    readFieldBool: 'function',
    setFieldBool: 'function',
    readFieldNumber: 'function',
    setFieldNumber: 'function',
    readSubField: 'function',
    setSubField: 'function',
    readSubFieldBool: 'function',
    setSubFieldBool: 'function',
    readFieldList: 'function',
    setFieldList: 'function',
  },
  'vault scope': {
    inVault: 'function',
    compileVaultScope: 'function',
    filterInVault: 'function',
    filterChangeSet: 'function',
    isConfigFile: 'function',
  },
  'option lists': {
    ENGINES: 'object',
    CAML_SPACES: 'object',
    CAML_LISTS: 'object',
    MKDN_BULLETS: 'object',
    INDENT_KINDS: 'object',
    JOT_TARGETS: 'object',
    INDEX_MODES: 'object',
  },
  'default paths': {
    CONFIG_FILE: 'string',
    CONFIG_FILES: 'object',
    DEFAULT_CONFIG_PATH: 'string',
  },
  'default values': {
    DEFAULT_CONFIG_TOML: 'string',
    DEFAULT_CONFIG: 'object',
    DEFAULT_VAULT: 'object',
    DEFAULT_KNOWTREE: 'object',
    DEFAULT_ATTR: 'object',
    DEFAULT_LINT: 'object',
  },
};

describe('contract: what the package exports', () => {

  describe('happy path', () => {

    it('the exports are the readme list, no more and no less', () => {
      const expected: Record<string, string> = Object.assign({}, ...Object.values(SURFACE));
      const actual: Record<string, string> = Object.fromEntries(
        Object.entries(trug).map(
          ([name, value]: [string, unknown]): [string, string] => [name, typeof value],
        ),
      );
      assert.deepStrictEqual(actual, expected);
    });

    it('the option lists and default paths match the readme values', () => {
      assert.deepStrictEqual({
        engines: trug.ENGINES,
        camlSpaces: trug.CAML_SPACES,
        camlLists: trug.CAML_LISTS,
        mkdnBullets: trug.MKDN_BULLETS,
        indentKinds: trug.INDENT_KINDS,
        jotTargets: trug.JOT_TARGETS,
        indexModes: trug.INDEX_MODES,
        configFile: trug.CONFIG_FILE,
        configFiles: trug.CONFIG_FILES,
        defaultConfigPath: trug.DEFAULT_CONFIG_PATH,
      }, {
        engines: ['caml', 'yaml'],
        camlSpaces: ['pretty', 'pad', 'none'],
        camlLists: ['mkdn', 'comma'],
        mkdnBullets: ['dash', 'asterisk', 'plus', 'none'],
        indentKinds: ['space', 'tab'],
        jotTargets: ['inbox', 'daily-note'],
        indexModes: ['file', 'cache', 'db'],
        configFile: 'config.toml',
        configFiles: [
          { name: 'config.toml', format: 'toml', ext: '.toml' },
          { name: 'config.yaml', format: 'yaml', ext: '.yaml' },
          { name: 'config.yml',  format: 'yaml', ext: '.yml' },
        ],
        defaultConfigPath: './config.toml',
      });
    });

    it('the default sections are the sections of the default config', () => {
      const expected: trug.TrugConfig = {
        vault: {
          name: 'wikibonsai',
          include: [],
          exclude: [
            '**/.*', '**/node_modules',
          ],
        },
        knowtree: { root: 'i.root', roles: { branch: 'index', leaf: 'entry' } },
        attr: { engine: 'caml', caml: { prefix: true, space: 'pretty', list: 'mkdn' } },
        lint: {
          case_file: 'kebab-case',
          case_header: 'kebab-case',
          indent_kind: 'space',
          indent_size: 2,
          mkdn_bullet: 'dash',
        },
        jot: { target: 'inbox', inbox: '_jot', prefix: 'jot:', bullet: true, pad: true },
      };
      const sections: trug.TrugConfig = {
        vault: trug.DEFAULT_VAULT,
        knowtree: trug.DEFAULT_KNOWTREE,
        attr: trug.DEFAULT_ATTR,
        lint: trug.DEFAULT_LINT,
        jot: trug.DEFAULT_CONFIG.jot,
      };
      assert.deepStrictEqual(trug.DEFAULT_CONFIG, expected);
      assert.deepStrictEqual(sections, expected);
    });

  });

});
