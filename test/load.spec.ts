import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import os from 'os';

import {
  loadConfig,
  loadConfigFromString,
  DEFAULT_CONFIG_PATH,
  DEFAULT_DOCTYPE_PATH,
  DEFAULT_GARDEN,
  DEFAULT_DOC,
  DEFAULT_LINT,
} from '../src/index';

import type { RigConfig } from '../src/index';


describe('rig-config', () => {

  describe('defaults', () => {

    it('DEFAULT_CONFIG_PATH', () => {
      assert.strictEqual(DEFAULT_CONFIG_PATH, './config.toml');
    });

    it('DEFAULT_DOCTYPE_PATH', () => {
      assert.strictEqual(DEFAULT_DOCTYPE_PATH, './t.doc.toml');
    });

    it('DEFAULT_GARDEN', () => {
      assert.strictEqual(DEFAULT_GARDEN.title, 'wikibonsai');
      assert.strictEqual(DEFAULT_GARDEN.root, 'i.bonsai');
      assert.strictEqual(DEFAULT_GARDEN.attrs, 'caml');
    });

    it('DEFAULT_DOC', () => {
      assert.ok(DEFAULT_DOC.kind);
      assert.ok(DEFAULT_DOC.kind!.doc);
      assert.strictEqual(DEFAULT_DOC.kind!.doc.color, '#31AF31');
      assert.ok(DEFAULT_DOC.kind!.zombie);
      assert.strictEqual(DEFAULT_DOC.kind!.zombie.emoji, '🧟');
      assert.ok(DEFAULT_DOC.kind!.template);
      assert.strictEqual(DEFAULT_DOC.kind!.template.emoji, '🧩');
    });

    it('DEFAULT_LINT', () => {
      assert.strictEqual(DEFAULT_LINT.indent_kind, 'space');
      assert.strictEqual(DEFAULT_LINT.indent_size, 2);
      assert.strictEqual(DEFAULT_LINT.mkdn_bullet, true);
      assert.strictEqual(DEFAULT_LINT.wikilink, true);
    });

  });

  describe('loadConfigFromString()', () => {

    describe('toml', () => {

      it('parses garden section', () => {
        const content = `
[garden]
title = "my-garden"
root = "i.bonsai"
attrs = "caml"
`;
        const config: RigConfig = loadConfigFromString(content, '.toml');
        assert.strictEqual(config.garden?.title, 'my-garden');
        assert.strictEqual(config.garden?.root, 'i.bonsai');
        assert.strictEqual(config.garden?.attrs, 'caml');
      });

      it('parses lint section', () => {
        const content = `
[lint]
indent_kind = "tab"
indent_size = 4
mkdn_bullet = false
wikilink = false
`;
        const config: RigConfig = loadConfigFromString(content, '.toml');
        assert.strictEqual(config.lint?.indent_kind, 'tab');
        assert.strictEqual(config.lint?.indent_size, 4);
        assert.strictEqual(config.lint?.mkdn_bullet, false);
        assert.strictEqual(config.lint?.wikilink, false);
      });

      it('parses doc section with kinds', () => {
        const content = `
[doc.kind.doc]
path = "/"
color = "#31AF31"

[doc.kind.zombie]
color = "#00000000"
`;
        const config: RigConfig = loadConfigFromString(content, '.toml');
        assert.strictEqual(config.doc?.kind?.doc?.path, '/');
        assert.strictEqual(config.doc?.kind?.doc?.color, '#31AF31');
        assert.strictEqual(config.doc?.kind?.zombie?.color, '#00000000');
      });

      it('parses full config', () => {
        const content = `
[garden]
title = "test-garden"
root = "root-node"
attrs = "yaml"

[doc.kind.doc]
path = "/"
color = "#FF0000"

[lint]
indent_kind = "space"
indent_size = 2
mkdn_bullet = true
wikilink = true
`;
        const config: RigConfig = loadConfigFromString(content, '.toml');
        assert.strictEqual(config.garden?.title, 'test-garden');
        assert.strictEqual(config.garden?.attrs, 'yaml');
        assert.strictEqual(config.doc?.kind?.doc?.color, '#FF0000');
        assert.strictEqual(config.lint?.indent_kind, 'space');
      });

      it('returns empty object for empty string', () => {
        const config: RigConfig = loadConfigFromString('', '.toml');
        assert.deepStrictEqual(config, {});
      });

    });

    describe('yaml', () => {

      it('parses garden section', () => {
        const content = `
garden:
  title: my-garden
  root: i.bonsai
  attrs: caml
`;
        const config: RigConfig = loadConfigFromString(content, '.yaml');
        assert.strictEqual(config.garden?.title, 'my-garden');
        assert.strictEqual(config.garden?.root, 'i.bonsai');
        assert.strictEqual(config.garden?.attrs, 'caml');
      });

      it('parses lint section', () => {
        const content = `
lint:
  indent_kind: tab
  indent_size: 4
  mkdn_bullet: false
  wikilink: false
`;
        const config: RigConfig = loadConfigFromString(content, '.yaml');
        assert.strictEqual(config.lint?.indent_kind, 'tab');
        assert.strictEqual(config.lint?.indent_size, 4);
        assert.strictEqual(config.lint?.mkdn_bullet, false);
        assert.strictEqual(config.lint?.wikilink, false);
      });

      it('supports .yml extension', () => {
        const content = `
garden:
  title: yml-garden
`;
        const config: RigConfig = loadConfigFromString(content, '.yml');
        assert.strictEqual(config.garden?.title, 'yml-garden');
      });

      it('returns empty object for empty string', () => {
        const config: RigConfig = loadConfigFromString('', '.yaml');
        assert.deepStrictEqual(config, {});
      });

    });

    describe('unsupported extension', () => {

      it('returns empty object', () => {
        const config: RigConfig = loadConfigFromString('some content', '.json');
        assert.deepStrictEqual(config, {});
      });

    });

  });

  describe('loadConfig()', () => {

    let tmpDir: string;

    beforeEach(() => {
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rig-config-test-'));
    });

    afterEach(() => {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    });

    it('loads toml file from path', () => {
      const filePath = path.join(tmpDir, 'config.toml');
      fs.writeFileSync(filePath, `
[garden]
title = "file-test"
root = "i.bonsai"
`);
      const config: RigConfig = loadConfig(filePath);
      assert.strictEqual(config.garden?.title, 'file-test');
    });

    it('loads yaml file from path', () => {
      const filePath = path.join(tmpDir, 'config.yaml');
      fs.writeFileSync(filePath, `
garden:
  title: yaml-test
  root: i.bonsai
`);
      const config: RigConfig = loadConfig(filePath);
      assert.strictEqual(config.garden?.title, 'yaml-test');
    });

    it('returns empty object for nonexistent file', () => {
      const config: RigConfig = loadConfig('/nonexistent/path/config.toml');
      assert.deepStrictEqual(config, {});
    });

  });

});
