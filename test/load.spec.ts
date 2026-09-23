import assert from 'node:assert/strict';
import sinon from 'sinon';
import fs from 'fs';
import path from 'path';
import os from 'os';

import {
  loadConfigFromString,
  DEFAULT_CONFIG_PATH,
  DEFAULT_DOCTYPE_PATH,
} from '../src/index';

import {
  loadConfig,
  DEFAULT_CONFIG,
  DEFAULT_VAULT,
  DEFAULT_SEMTREE,
  DEFAULT_ATTR,
  DEFAULT_LINT,
  DEFAULT_DOC,
} from '../src/node';

import type { TrugConfig } from '../src/index';


describe('load', () => {

  describe('defaults', () => {

    it('DEFAULT_CONFIG_PATH', () => {
      assert.strictEqual(DEFAULT_CONFIG_PATH, './config.toml');
    });

    it('DEFAULT_DOCTYPE_PATH', () => {
      assert.strictEqual(DEFAULT_DOCTYPE_PATH, './t.doc.toml');
    });

    it('DEFAULT_CONFIG loaded from config.toml', () => {
      assert.ok(DEFAULT_CONFIG.vault);
      assert.ok(DEFAULT_CONFIG.semtree);
      assert.ok(DEFAULT_CONFIG.attr);
      assert.ok(DEFAULT_CONFIG.lint);
      assert.strictEqual(DEFAULT_CONFIG.doc, undefined);
    });

    it('DEFAULT_VAULT', () => {
      assert.strictEqual(DEFAULT_VAULT.title, 'wikibonsai');
      assert.strictEqual(DEFAULT_VAULT.index, undefined);
    });

    it('DEFAULT_SEMTREE root', () => {
      assert.strictEqual(DEFAULT_SEMTREE.root, 'i.root');
    });

    it('DEFAULT_ATTR (serialization)', () => {
      assert.strictEqual(DEFAULT_ATTR.engine, 'caml');
      assert.strictEqual(DEFAULT_ATTR.caml_prefix, true);
      assert.strictEqual(DEFAULT_ATTR.caml_space, 'pretty');
      assert.strictEqual(DEFAULT_ATTR.caml_list, 'mkdn');
    });

    it('DEFAULT_LINT (formatting + checks)', () => {
      assert.strictEqual(DEFAULT_LINT.case_file, 'kebab-case');
      assert.strictEqual(DEFAULT_LINT.case_header, 'kebab-case');
      assert.strictEqual(DEFAULT_LINT.mkdn_bullet, 'dash');
      assert.strictEqual(DEFAULT_LINT.indent_kind, 'space');
      assert.strictEqual(DEFAULT_LINT.indent_size, 2);
    });

    it('DEFAULT_DOC is empty (doctype rows live in almanac t.doc.toml)', () => {
      assert.deepStrictEqual(DEFAULT_DOC, {});
    });

  });

  describe('loadConfigFromString()', () => {

    describe('toml', () => {

      it('parses vault section', () => {
        const content: string = '[vault]\n'
                      + 'title = "my-vault"\n'
                      + 'index = "file"\n'
                      + "include = ['a']\n"
                      + "exclude = ['config.toml']\n";
        const config: TrugConfig = loadConfigFromString(content, '.toml');
        assert.strictEqual(config.vault?.title, 'my-vault');
        assert.strictEqual(config.vault?.index, 'file');
        assert.deepStrictEqual(config.vault?.include, ['a']);
        assert.deepStrictEqual(config.vault?.exclude, ['config.toml']);
      });

      it('parses semtree section (root + tree-scope include/exclude)', () => {
        const content: string = '[semtree]\n'
                      + "root = 'i.bonsai'\n"
                      + "include = ['i.bonsai']\n"
                      + "exclude = ['i.draft', 'i.archive']\n";
        const config: TrugConfig = loadConfigFromString(content, '.toml');
        assert.strictEqual(config.semtree?.root, 'i.bonsai');
        assert.deepStrictEqual(config.semtree?.include, ['i.bonsai']);
        assert.deepStrictEqual(config.semtree?.exclude, ['i.draft', 'i.archive']);
      });

      it('parses attr section (serialization)', () => {
        const content: string = '[attr]\n'
                      + 'engine = "yaml"\n'
                      + 'caml_prefix = false\n'
                      + 'caml_space = "pad"\n'
                      + 'caml_list = "comma"\n';
        const config: TrugConfig = loadConfigFromString(content, '.toml');
        assert.strictEqual(config.attr?.engine, 'yaml');
        assert.strictEqual(config.attr?.caml_prefix, false);
        assert.strictEqual(config.attr?.caml_space, 'pad');
        assert.strictEqual(config.attr?.caml_list, 'comma');
      });

      it('parses lint section', () => {
        const content: string = '[lint]\n'
                      + 'case_file = "snake_case"\n'
                      + 'case_header = "lower case"\n'
                      + 'mkdn_bullet = "asterisk"\n'
                      + 'indent_kind = "tab"\n'
                      + 'indent_size = 4\n'
                      + 'col_width = 80\n';
        const config: TrugConfig = loadConfigFromString(content, '.toml');
        assert.strictEqual(config.lint?.case_file, 'snake_case');
        assert.strictEqual(config.lint?.case_header, 'lower case');
        assert.strictEqual(config.lint?.mkdn_bullet, 'asterisk');
        assert.strictEqual(config.lint?.indent_kind, 'tab');
        assert.strictEqual(config.lint?.indent_size, 4);
        assert.strictEqual(config.lint?.col_width, 80);
      });

      it('parses doc.kind section', () => {
        const content: string = '[doc.kind.default]\n'
                      + 'path = "/"\n'
                      + 'color = "#3e5c50"\n'
                      + '\n'
                      + '[doc.kind.zombie]\n'
                      + 'icon = "x"\n'
                      + 'color = "#999"\n';
        const config: TrugConfig = loadConfigFromString(content, '.toml');
        assert.strictEqual(config.doc?.kind?.default?.path, '/');
        assert.strictEqual(config.doc?.kind?.default?.color, '#3e5c50');
        assert.strictEqual(config.doc?.kind?.zombie?.icon, 'x');
      });

      it('parses full config', () => {
        const content: string = '[vault]\n'
                      + 'title = "test-vault"\n'
                      + '\n'
                      + '[semtree]\n'
                      + 'root = "root-node"\n'
                      + '\n'
                      + '[attr]\n'
                      + 'engine = "caml"\n'
                      + '\n'
                      + '[lint]\n'
                      + 'indent_size = 2\n'
                      + '\n'
                      + '[doc.kind.default]\n'
                      + 'path = "/"\n'
                      + 'color = "#FF0000"\n';
        const config: TrugConfig = loadConfigFromString(content, '.toml');
        assert.strictEqual(config.vault?.title, 'test-vault');
        assert.strictEqual(config.semtree?.root, 'root-node');
        assert.strictEqual(config.attr?.engine, 'caml');
        assert.strictEqual(config.lint?.indent_size, 2);
        assert.strictEqual(config.doc?.kind?.default?.color, '#FF0000');
      });

      it('returns empty object for empty string', () => {
        const config: TrugConfig = loadConfigFromString('', '.toml');
        assert.deepStrictEqual(config, {});
      });

    });

    describe('yaml', () => {

      it('parses vault section', () => {
        const content: string = 'vault:\n'
                      + '  title: my-vault\n'
                      + '  index: file\n';
        const config: TrugConfig = loadConfigFromString(content, '.yaml');
        assert.strictEqual(config.vault?.title, 'my-vault');
        assert.strictEqual(config.vault?.index, 'file');
      });

      it('parses attr + lint sections', () => {
        const content: string = 'attr:\n'
                      + '  engine: yaml\n'
                      + '  caml_space: pad\n'
                      + 'lint:\n'
                      + '  case_file: snake_case\n'
                      + '  indent_size: 4\n';
        const config: TrugConfig = loadConfigFromString(content, '.yaml');
        assert.strictEqual(config.attr?.engine, 'yaml');
        assert.strictEqual(config.attr?.caml_space, 'pad');
        assert.strictEqual(config.lint?.case_file, 'snake_case');
        assert.strictEqual(config.lint?.indent_size, 4);
      });

      it('supports .yml extension', () => {
        const content: string = 'vault:\n'
                      + '  title: yml-vault\n';
        const config: TrugConfig = loadConfigFromString(content, '.yml');
        assert.strictEqual(config.vault?.title, 'yml-vault');
      });

      it('returns empty object for empty string', () => {
        const config: TrugConfig = loadConfigFromString('', '.yaml');
        assert.deepStrictEqual(config, {});
      });

    });

    describe('unsupported extension', () => {

      it('returns empty object', () => {
        const config: TrugConfig = loadConfigFromString('some content', '.json');
        assert.deepStrictEqual(config, {});
      });

    });

  });

  describe('no filesystem dependency', () => {

    it('defaults module does not import fs', () => {
      const defaultsSrc: string = fs.readFileSync(
        path.join(__dirname, '..', 'src', 'lib', 'defaults.ts'),
        'utf8',
      );
      assert.ok(!defaultsSrc.includes('import fs'), 'defaults.ts should not import fs');
      assert.ok(!defaultsSrc.includes("require('fs')"), 'defaults.ts should not require fs');
    });

    it('loadConfigFromString works without filesystem access', () => {
      const readStub: sinon.SinonStub = sinon.stub(fs, 'readFileSync').throws(new Error('fs.readFileSync called'));
      const existsStub: sinon.SinonStub = sinon.stub(fs, 'existsSync').throws(new Error('fs.existsSync called'));
      try {
        const content: string = '[vault]\ntitle = "browser-safe"\n';
        const config: TrugConfig = loadConfigFromString(content, '.toml');
        assert.strictEqual(config.vault?.title, 'browser-safe');
      } finally {
        readStub.restore();
        existsStub.restore();
      }
    });

  });

  describe('loadConfig()', () => {

    let tmpDir: string;

    beforeEach(() => {
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'trug-test-'));
    });

    afterEach(() => {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    });

    it('loads toml file from path', () => {
      const filePath: string = path.join(tmpDir, 'config.toml');
      fs.writeFileSync(filePath, '[vault]\ntitle = "file-test"\n');
      const config: TrugConfig = loadConfig(filePath);
      assert.strictEqual(config.vault?.title, 'file-test');
    });

    it('loads yaml file from path', () => {
      const filePath: string = path.join(tmpDir, 'config.yaml');
      fs.writeFileSync(filePath, 'vault:\n  title: yaml-test\n');
      const config: TrugConfig = loadConfig(filePath);
      assert.strictEqual(config.vault?.title, 'yaml-test');
    });

    it('returns empty object for nonexistent file', () => {
      const config: TrugConfig = loadConfig('/nonexistent/path/config.toml');
      assert.deepStrictEqual(config, {});
    });

  });

  describe('browser-safe entry (no fs dependency)', () => {

    it('main entry source does not import fs', () => {
      const indexSrc: string = fs.readFileSync(
        path.join(__dirname, '..', 'src', 'index.ts'), 'utf8'
      );
      assert.ok(!indexSrc.includes("from 'fs'"), 'index.ts should not import fs');
      assert.ok(!indexSrc.includes("require('fs')"), 'index.ts should not require fs');
    });

    it('main entry source does not import defaults-node', () => {
      const indexSrc: string = fs.readFileSync(
        path.join(__dirname, '..', 'src', 'index.ts'), 'utf8'
      );
      assert.ok(!indexSrc.includes('defaults-node'), 'index.ts should not reference defaults-node');
    });

  });

});
