import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';

import * as trug from '../../src/index';

interface TextCase {
  content: string;
  ext: string;
  expected: trug.TrugConfig;
}

interface TextErrorCase {
  content: string;
  ext: string;
  error: RegExp;
}

interface FileCase {
  file: string;
  content: string;
  expected: trug.TrugConfig;
}

interface FileErrorCase {
  file: string;
  content: string;
  error: RegExp;
}

const CONFIG: trug.TrugConfig = {
  vault: { name: 'my-vault', index: 'file', include: ['drafts/keep.md'], exclude: ['drafts'] },
  knowtree: { root: 'i.bonsai', roles: { branch: 'map', leaf: 'card' } },
  attr: { engine: 'yaml', caml: { prefix: false, space: 'pad', list: 'comma' } },
  lint: { case_file: 'snake_case', indent_kind: 'tab', indent_size: 4, strict: true },
  jot: { target: 'daily-note', bullet: false },
};

const TOML: string = '[vault]\n'
                   + 'name = "my-vault"\n'
                   + 'index = "file"\n'
                   + 'include = ["drafts/keep.md"]\n'
                   + 'exclude = ["drafts"]\n'
                   + '[knowtree]\n'
                   + 'root = "i.bonsai"\n'
                   + '[knowtree.roles]\n'
                   + 'branch = "map"\n'
                   + 'leaf = "card"\n'
                   + '[attr]\n'
                   + 'engine = "yaml"\n'
                   + '[attr.caml]\n'
                   + 'prefix = false\n'
                   + 'space = "pad"\n'
                   + 'list = "comma"\n'
                   + '[lint]\n'
                   + 'case_file = "snake_case"\n'
                   + 'indent_kind = "tab"\n'
                   + 'indent_size = 4\n'
                   + 'strict = true\n'
                   + '[jot]\n'
                   + 'target = "daily-note"\n'
                   + 'bullet = false\n';

const YAML: string = 'vault:\n'
                   + '  name: my-vault\n'
                   + '  index: file\n'
                   + '  include: [drafts/keep.md]\n'
                   + '  exclude: [drafts]\n'
                   + 'knowtree:\n'
                   + '  root: i.bonsai\n'
                   + '  roles:\n'
                   + '    branch: map\n'
                   + '    leaf: card\n'
                   + 'attr:\n'
                   + '  engine: yaml\n'
                   + '  caml:\n'
                   + '    prefix: false\n'
                   + '    space: pad\n'
                   + '    list: comma\n'
                   + 'lint:\n'
                   + '  case_file: snake_case\n'
                   + '  indent_kind: tab\n'
                   + '  indent_size: 4\n'
                   + '  strict: true\n'
                   + 'jot:\n'
                   + '  target: daily-note\n'
                   + '  bullet: false\n';

describe('contract: config text becomes a config', () => {

  const testText = (params: TextCase) => (): void => {
    const actual: trug.TrugConfig = trug.loadConfigFromString(params.content, params.ext);
    assert.deepStrictEqual(actual, params.expected);
  };

  const testTextError = (params: TextErrorCase) => (): void => {
    assert.throws(() => trug.loadConfigFromString(params.content, params.ext), params.error);
  };

  describe('success', () => {

    it('toml, every section', testText({ content: TOML, ext: '.toml', expected: CONFIG }));

    it('yaml, every section', testText({ content: YAML, ext: '.yaml', expected: CONFIG }));

    it('yml, every section', testText({ content: YAML, ext: '.yml', expected: CONFIG }));

  });

  describe('error', () => {

    it('malformed toml throws, naming the row', testTextError({
      content: '[vault]\nname = \n',
      ext: '.toml',
      error: /row 2/,
    }));

    it('malformed yaml throws, naming the line', testTextError({
      content: 'vault:\n  name: "unclosed\n',
      ext: '.yaml',
      error: /\(\d+:\d+\)/,
    }));

  });

  describe('edge', () => {

    it('empty toml is an empty config', testText({ content: '', ext: '.toml', expected: {} }));

    it('empty yaml is an empty config', testText({ content: '', ext: '.yaml', expected: {} }));

    it('comments alone are an empty config', testText({
      content: '# nothing set\n',
      ext: '.yaml',
      expected: {},
    }));

    it('unknown sections parse through untouched', testText({
      content: '[vault]\nname = "v"\n[mine]\nkey = [1, 2]\n',
      ext: '.toml',
      expected: { vault: { name: 'v' }, mine: { key: [1, 2] } },
    }));

  });

});

describe('contract: a config file becomes a config', () => {

  let dir: string;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'trug-contract-'));
  });

  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  const testFile = (params: FileCase) => (): void => {
    const uri: string = path.join(dir, params.file);
    fs.writeFileSync(uri, params.content);
    assert.deepStrictEqual(trug.loadConfig(uri), { data: params.expected, errors: [] });
  };

  const testFileError = (params: FileErrorCase) => (): void => {
    const uri: string = path.join(dir, params.file);
    fs.writeFileSync(uri, params.content);
    assert.throws(() => trug.loadConfig(uri), params.error);
  };

  describe('success', () => {

    it('config.toml', testFile({ file: 'config.toml', content: TOML, expected: CONFIG }));

    it('config.yaml', testFile({ file: 'config.yaml', content: YAML, expected: CONFIG }));

    it('config.yml', testFile({ file: 'config.yml', content: YAML, expected: CONFIG }));

    it('the planted template loads as the default config', testFile({
      file: 'config.toml',
      content: trug.DEFAULT_CONFIG_TOML,
      expected: trug.DEFAULT_CONFIG,
    }));

  });

  describe('error', () => {

    it('a file that is present but unreadable is an error naming it', () => {
      assert.deepStrictEqual(trug.loadConfig(dir), {
        data: {},
        errors: [{
          rule: 'unreadable',
          message: `failed to read ${dir}: EISDIR: illegal operation on a directory, read`,
        }],
      });
    });

    it('a toml file that does not parse throws', testFileError({
      file: 'config.toml',
      content: '[vault]\nname = \n',
      error: /row 2/,
    }));

    it('a yaml file that does not parse throws', testFileError({
      file: 'config.yaml',
      content: 'vault:\n  name: "unclosed\n',
      error: /\(\d+:\d+\)/,
    }));

  });

  describe('edge', () => {

    it('a missing file is an empty config with no errors', () => {
      const actual: trug.LoadResult = trug.loadConfig(path.join(dir, 'config.toml'));
      assert.deepStrictEqual(actual, { data: {}, errors: [] });
    });

    it('an empty file is an empty config with no errors', testFile({
      file: 'config.toml',
      content: '',
      expected: {},
    }));

  });

});
