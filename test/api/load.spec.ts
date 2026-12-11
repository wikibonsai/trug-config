import assert from 'node:assert/strict';
import sinon from 'sinon';
import fs from 'fs';
import path from 'path';
import os from 'os';

import {
  loadConfigFromString,
  loadConfig,
  CONFIG_FILES,
  DEFAULT_CONFIG_PATH,
  DEFAULT_CONFIG_TOML,
  DEFAULT_CONFIG,
  DEFAULT_VAULT,
  DEFAULT_KNOWTREE,
  DEFAULT_ATTR,
  DEFAULT_LINT,
} from '../../src/index';

import type { TrugConfig } from '../../src/index';


describe('load', () => {

  describe('defaults', () => {

    it('DEFAULT_CONFIG_PATH', () => {
      assert.strictEqual(DEFAULT_CONFIG_PATH, './config.toml');
    });

    it('DEFAULT_CONFIG_TOML is the commented template and round-trips to DEFAULT_CONFIG', () => {
      // the raw text keeps the user-facing comments (option lists + explanations)
      assert.match(DEFAULT_CONFIG_TOML, /\[attr\]/);
      assert.match(DEFAULT_CONFIG_TOML, /# "caml" \| "yaml"/);
      // the two generated artifacts can never skew: text parses to the values
      assert.deepStrictEqual(loadConfigFromString('.toml', DEFAULT_CONFIG_TOML), DEFAULT_CONFIG);
    });

    it('[TODO] scratchpad lines stay in the source but are stripped from both artifacts', () => {
      // the source config.toml keeps the work-in-progress lines (a local scratchpad)...
      const sourcePath: string = path.join(__dirname, '../../src/default/config.toml');
      assert.match(fs.readFileSync(sourcePath, 'utf8'), /\[TODO\]/);
      // ...but neither generated artifact carries them: not the planting template...
      assert.doesNotMatch(DEFAULT_CONFIG_TOML, /\[TODO\]/);
      // ...and not the parsed values (the WIP lint keys never populate).
      assert.strictEqual(DEFAULT_CONFIG.lint?.col_width, undefined);
      assert.strictEqual(DEFAULT_CONFIG.lint?.strict, undefined);
    });

    it('DEFAULT_CONFIG loaded from config.toml', () => {
      assert.ok(DEFAULT_CONFIG.vault);
      assert.ok(DEFAULT_CONFIG.knowtree);
      assert.ok(DEFAULT_CONFIG.attr);
      assert.ok(DEFAULT_CONFIG.lint);
    });

    it('DEFAULT_VAULT', () => {
      assert.strictEqual(DEFAULT_VAULT.name, 'wikibonsai');
      assert.strictEqual(DEFAULT_VAULT.index, undefined);
    });

    it('DEFAULT_KNOWTREE root', () => {
      assert.strictEqual(DEFAULT_KNOWTREE.root, 'i.root');
    });

    it('DEFAULT_ATTR (serialization; caml style nested)', () => {
      assert.strictEqual(DEFAULT_ATTR.engine, 'caml');
      assert.strictEqual(DEFAULT_ATTR.caml?.prefix, true);
      assert.strictEqual(DEFAULT_ATTR.caml?.space, 'pretty');
      assert.strictEqual(DEFAULT_ATTR.caml?.list, 'mkdn');
    });

    it('DEFAULT_LINT (formatting + checks)', () => {
      assert.strictEqual(DEFAULT_LINT.case_file, 'kebab-case');
      assert.strictEqual(DEFAULT_LINT.case_header, 'kebab-case');
      assert.strictEqual(DEFAULT_LINT.mkdn_bullet, 'dash');
      assert.strictEqual(DEFAULT_LINT.indent_kind, 'space');
      assert.strictEqual(DEFAULT_LINT.indent_size, 2);
    });

  });

  describe('loadConfigFromString()', () => {

    describe('toml', () => {

      it('parses vault section', () => {
        const content: string = '[vault]\n'
                              + 'name = "my-vault"\n'
                              + 'index = "file"\n'
                              + "include = ['a']\n"
                              + "exclude = ['config.toml']\n";
        const config: TrugConfig = loadConfigFromString('.toml', content);
        assert.strictEqual(config.vault?.name, 'my-vault');
        assert.strictEqual(config.vault?.index, 'file');
        assert.deepStrictEqual(config.vault?.include, ['a']);
        assert.deepStrictEqual(config.vault?.exclude, ['config.toml']);
      });

      it('parses knowtree section (root + tree-scope include/exclude)', () => {
        const content: string = '[knowtree]\n'
                              + "root = 'i.bonsai'\n"
                              + "include = ['i.bonsai']\n"
                              + "exclude = ['i.draft', 'i.archive']\n";
        const config: TrugConfig = loadConfigFromString('.toml', content);
        assert.strictEqual(config.knowtree?.root, 'i.bonsai');
        assert.deepStrictEqual(config.knowtree?.include, ['i.bonsai']);
        assert.deepStrictEqual(config.knowtree?.exclude, ['i.draft', 'i.archive']);
      });

      it('parses attr section (serialization; caml style nests under [attr.caml])', () => {
        const content: string = '[attr]\n'
                              + 'engine = "yaml"\n'
                              + '[attr.caml]\n'
                              + 'prefix = false\n'
                              + 'space = "pad"\n'
                              + 'list = "comma"\n';
        const config: TrugConfig = loadConfigFromString('.toml', content);
        assert.strictEqual(config.attr?.engine, 'yaml');
        assert.strictEqual(config.attr?.caml?.prefix, false);
        assert.strictEqual(config.attr?.caml?.space, 'pad');
        assert.strictEqual(config.attr?.caml?.list, 'comma');
      });

      it('parses lint section', () => {
        const content: string = '[lint]\n'
                              + 'case_file = "snake_case"\n'
                              + 'case_header = "lower case"\n'
                              + 'mkdn_bullet = "asterisk"\n'
                              + 'indent_kind = "tab"\n'
                              + 'indent_size = 4\n'
                              + 'col_width = 80\n';
        const config: TrugConfig = loadConfigFromString('.toml', content);
        assert.strictEqual(config.lint?.case_file, 'snake_case');
        assert.strictEqual(config.lint?.case_header, 'lower case');
        assert.strictEqual(config.lint?.mkdn_bullet, 'asterisk');
        assert.strictEqual(config.lint?.indent_kind, 'tab');
        assert.strictEqual(config.lint?.indent_size, 4);
        assert.strictEqual(config.lint?.col_width, 80);
      });

      it('parses full config', () => {
        const content: string = '[vault]\n'
                              + 'name = "test-vault"\n'
                              + '\n'
                              + '[knowtree]\n'
                              + 'root = "root-node"\n'
                              + '\n'
                              + '[attr]\n'
                              + 'engine = "caml"\n'
                              + '\n'
                              + '[lint]\n'
                              + 'indent_size = 2\n';
        const config: TrugConfig = loadConfigFromString('.toml', content);
        assert.strictEqual(config.vault?.name, 'test-vault');
        assert.strictEqual(config.knowtree?.root, 'root-node');
        assert.strictEqual(config.attr?.engine, 'caml');
        assert.strictEqual(config.lint?.indent_size, 2);
      });

      it('returns empty object for empty string', () => {
        const config: TrugConfig = loadConfigFromString('.toml', '');
        assert.deepStrictEqual(config, {});
      });

    });

    describe('yaml', () => {

      it('parses vault section', () => {
        const content: string = 'vault:\n'
                              + '  name: my-vault\n'
                              + '  index: file\n';
        const config: TrugConfig = loadConfigFromString('.yaml', content);
        assert.strictEqual(config.vault?.name, 'my-vault');
        assert.strictEqual(config.vault?.index, 'file');
      });

      it('parses attr + lint sections', () => {
        const content: string = 'attr:\n'
                              + '  engine: yaml\n'
                              + '  caml:\n'
                              + '    space: pad\n'
                              + 'lint:\n'
                              + '  case_file: snake_case\n'
                              + '  indent_size: 4\n';
        const config: TrugConfig = loadConfigFromString('.yaml', content);
        assert.strictEqual(config.attr?.engine, 'yaml');
        assert.strictEqual(config.attr?.caml?.space, 'pad');
        assert.strictEqual(config.lint?.case_file, 'snake_case');
        assert.strictEqual(config.lint?.indent_size, 4);
      });

      it('supports .yml extension', () => {
        const content: string = 'vault:\n'
                              + '  name: yml-vault\n';
        const config: TrugConfig = loadConfigFromString('.yml', content);
        assert.strictEqual(config.vault?.name, 'yml-vault');
      });

      it('returns empty object for empty string', () => {
        const config: TrugConfig = loadConfigFromString('.yaml', '');
        assert.deepStrictEqual(config, {});
      });

    });

    describe('unsupported extension', () => {

      it('throws, naming the extension', () => {
        assert.throws(
          () => loadConfigFromString('.json', 'some content'),
          { message: 'unsupported config extension ".json", expected .toml, .yaml or .yml' },
        );
      });

    });

  });

  describe('no filesystem dependency', () => {

    it('defaults module does not import fs', () => {
      const defaultsSrc: string = fs.readFileSync(
        path.join(__dirname, '..', '..', 'src', 'lib', 'defaults.ts'),
        'utf8',
      );
      assert.ok(!defaultsSrc.includes('import fs'), 'defaults.ts should not import fs');
      assert.ok(!defaultsSrc.includes("require('fs')"), 'defaults.ts should not require fs');
    });

    it('loadConfigFromString works without filesystem access', () => {
      const readStub: sinon.SinonStub = sinon.stub(fs, 'readFileSync')
                                             .throws(new Error('fs.readFileSync called'));
      const existsStub: sinon.SinonStub = sinon.stub(fs, 'existsSync')
                                               .throws(new Error('fs.existsSync called'));
      try {
        const content: string = '[vault]\n'
                              + 'name = "browser-safe"\n';
        const config: TrugConfig = loadConfigFromString('.toml', content);
        assert.strictEqual(config.vault?.name, 'browser-safe');
      } finally {
        readStub.restore();
        existsStub.restore();
      }
    });

  });

  describe('CONFIG_FILES', () => {

    it('lists the config file names in resolution order, toml first', () => {
      assert.deepStrictEqual(
        CONFIG_FILES.map((f: { name: string }): string => f.name),
        ['config.toml', 'config.yaml', 'config.yml'],
      );
    });

    it('each extension parses through loadConfigFromString', () => {
      assert.deepStrictEqual(
        CONFIG_FILES.map((f: { format: string; ext: string }): string => `${f.format}${f.ext}`),
        ['toml.toml', 'yaml.yaml', 'yaml.yml'],
      );
      for (const f of CONFIG_FILES) {
        const content: string = f.format === 'toml' ? 'a = 1' : 'a: 1';
        assert.strictEqual(loadConfigFromString(f.ext, content).a, 1);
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
      fs.writeFileSync(
        filePath,
        '[vault]\n'
      + 'name = "file-test"\n',
      );
      const config: TrugConfig = loadConfig(filePath).data;
      assert.strictEqual(config.vault?.name, 'file-test');
    });

    it('loads yaml file from path', () => {
      const filePath: string = path.join(tmpDir, 'config.yaml');
      fs.writeFileSync(
        filePath,
        'vault:\n'
      + '  name: yaml-test\n',
      );
      const config: TrugConfig = loadConfig(filePath).data;
      assert.strictEqual(config.vault?.name, 'yaml-test');
    });

    it('nonexistent file; empty config, no errors (a missing config is legitimate)', () => {
      assert.deepStrictEqual(loadConfig('/nonexistent/path/config.toml'), { data: {}, errors: [] });
    });

  });

  describe('browser-safe entry (no fs dependency)', () => {

    it('main entry source does not import fs', () => {
      const indexSrc: string = fs.readFileSync(
        path.join(__dirname, '..', '..', 'src', 'index.ts'), 'utf8',
      );
      assert.ok(!indexSrc.includes("from 'fs'"), 'index.ts should not import fs');
      assert.ok(!indexSrc.includes("require('fs')"), 'index.ts should not require fs');
    });

    it('main entry source does not import defaults-node', () => {
      const indexSrc: string = fs.readFileSync(
        path.join(__dirname, '..', '..', 'src', 'index.ts'), 'utf8',
      );
      assert.ok(!indexSrc.includes('defaults-node'), 'index.ts should not reference defaults-node');
    });

  });

});
