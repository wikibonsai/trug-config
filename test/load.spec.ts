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
  DEFAULT_GARDEN,
  DEFAULT_AUTH,
  DEFAULT_FORMAT,
  DEFAULT_DOC,
  DEFAULT_REL,
  DEFAULT_ATTR,
  DEFAULT_LINT,
} from '../src/node';

import type { TrugConfig } from '../src/index';


describe('trug', () => {

  describe('defaults', () => {

    it('DEFAULT_CONFIG_PATH', () => {
      assert.strictEqual(DEFAULT_CONFIG_PATH, './config.toml');
    });

    it('DEFAULT_DOCTYPE_PATH', () => {
      assert.strictEqual(DEFAULT_DOCTYPE_PATH, './t.doc.toml');
    });

    it('DEFAULT_CONFIG loaded from config.toml', () => {
      assert.ok(DEFAULT_CONFIG.garden);
      assert.ok(DEFAULT_CONFIG.format);
      assert.ok(DEFAULT_CONFIG.doc);
      assert.ok(DEFAULT_CONFIG.rel);
      assert.ok(DEFAULT_CONFIG.attr);
    });

    it('DEFAULT_GARDEN', () => {
      assert.strictEqual(DEFAULT_GARDEN.title, 'wikibonsai');
      // root moved from [garden] to [semtree] (it's a tree concept)
      assert.strictEqual(DEFAULT_GARDEN.root, undefined);
      // index/confirm/save ship commented out (documented, not defaulted)
      assert.strictEqual(DEFAULT_GARDEN.index, undefined);
      assert.strictEqual(DEFAULT_GARDEN.confirm, undefined);
      assert.strictEqual(DEFAULT_GARDEN.save, undefined);
    });

    it('DEFAULT semtree root (moved from [garden])', () => {
      assert.strictEqual(DEFAULT_CONFIG.semtree?.root, 'i.root');
    });

    it('DEFAULT_AUTH', () => {
      assert.strictEqual(DEFAULT_AUTH.mode, 'user');
      assert.strictEqual(DEFAULT_AUTH.owner, '');
      assert.strictEqual(DEFAULT_AUTH.agent, '');
      assert.strictEqual(DEFAULT_AUTH.password, false);
    });

    it('DEFAULT_FORMAT', () => {
      assert.strictEqual(DEFAULT_FORMAT.case_file, 'kebab-case');
      assert.strictEqual(DEFAULT_FORMAT.header, 'html-id');
      assert.strictEqual(DEFAULT_FORMAT.mkdn_bullet, 'dash');
      assert.strictEqual(DEFAULT_FORMAT.indent_kind, 'space');
      assert.strictEqual(DEFAULT_FORMAT.indent_size, 2);
      assert.strictEqual(DEFAULT_FORMAT.attrs, 'caml');
      assert.strictEqual(DEFAULT_FORMAT.caml_prefix, true);
      assert.strictEqual(DEFAULT_FORMAT.caml_space, 'pretty');
    });

    it('DEFAULT_DOC has kind, state, and phase (the state/phase split)', () => {
      // kind — actual document categories only (zombie is a STATE, not a kind)
      assert.ok(DEFAULT_DOC.kind);
      assert.ok(DEFAULT_DOC.kind!.default);
      assert.strictEqual(DEFAULT_DOC.kind!.default.path, '/');
      assert.strictEqual(DEFAULT_DOC.kind!.default.color, '#3e5c50');
      assert.ok(DEFAULT_DOC.kind!.template);
      assert.strictEqual(DEFAULT_DOC.kind!.template.prefix, 't.');
      assert.strictEqual(DEFAULT_DOC.kind!.template.icon, '🧩');
      assert.ok(DEFAULT_DOC.kind!.media);
      assert.strictEqual(DEFAULT_DOC.kind!.media.path, '/media/');
      assert.strictEqual((DEFAULT_DOC.kind as Record<string, unknown>).zombie, undefined);
      // state — docstate (does the document exist?)
      assert.ok(DEFAULT_DOC.state);
      assert.ok(DEFAULT_DOC.state!.zombie);
      assert.strictEqual(DEFAULT_DOC.state!.zombie.icon, '🧟');
      assert.strictEqual(DEFAULT_DOC.state!.zombie.color, '#959DA5');
      // phase — graph position
      assert.ok(DEFAULT_DOC.phase);
      assert.ok(DEFAULT_DOC.phase!.orphan);
      assert.ok(DEFAULT_DOC.phase!.isolate);
    });

    it('DEFAULT_REL', () => {
      assert.ok(DEFAULT_REL.kind);
      assert.ok(DEFAULT_REL.kind!.fam);
      assert.strictEqual(DEFAULT_REL.kind!.fam!.parent!.sync, 'hypernym');
      assert.strictEqual(DEFAULT_REL.kind!.fam!.child!.sync, 'hyponym');
      assert.ok(DEFAULT_REL.kind!.ref);
      assert.deepStrictEqual(DEFAULT_REL.kind!.ref!.sync, ['synonym', 'antonym']);
    });

    it('DEFAULT_ATTR', () => {
      assert.strictEqual(DEFAULT_ATTR.title, 'title');
      assert.strictEqual(DEFAULT_ATTR.def, 'def');
      assert.strictEqual(DEFAULT_ATTR.tag, 'tag');
      assert.strictEqual(DEFAULT_ATTR.open, 'open');
      assert.ok(DEFAULT_ATTR.id);
      assert.strictEqual(DEFAULT_ATTR.id!.alphabet, '');
      assert.strictEqual(DEFAULT_ATTR.id!.size, 21);
      assert.ok(DEFAULT_ATTR.update);
      assert.strictEqual(DEFAULT_ATTR.update!.timestamp!.create, 'ctime');
      assert.strictEqual(DEFAULT_ATTR.update!.timestamp!.modified, 'mtime');
      assert.strictEqual(DEFAULT_ATTR.update!.timestamp!.viewed, 'vtime');
      assert.strictEqual(DEFAULT_ATTR.update!.timestamp!.published, 'ptime');
      assert.strictEqual(DEFAULT_ATTR.update!.date!.create, 'cdate');
      assert.strictEqual(DEFAULT_ATTR.update!.date!.modified, 'mdate');
    });

    it('DEFAULT_LINT is backwards-compat alias for DEFAULT_FORMAT', () => {
      assert.strictEqual(DEFAULT_LINT, DEFAULT_FORMAT);
    });

  });

  describe('loadConfigFromString()', () => {

    describe('toml', () => {

      it('parses garden section', () => {
        const content = '[garden]\n'
                      + 'title = "my-garden"\n'
                      + 'root = "i.bonsai"\n'
                      + 'index = "file"\n'
                      + 'confirm = true\n'
                      + 'save = "auto"\n';
        const config: TrugConfig = loadConfigFromString(content, '.toml');
        assert.strictEqual(config.garden?.title, 'my-garden');
        assert.strictEqual(config.garden?.root, 'i.bonsai');
        assert.strictEqual(config.garden?.index, 'file');
        assert.strictEqual(config.garden?.confirm, true);
        assert.strictEqual(config.garden?.save, 'auto');
      });

      it('parses semtree section (root + tree-scope include/exclude)', () => {
        const content = '[semtree]\n'
                      + "root = 'i.bonsai'\n"
                      + "include = ['i.bonsai']\n"
                      + "exclude = ['i.draft', 'i.archive']\n";
        const config: TrugConfig = loadConfigFromString(content, '.toml');
        assert.strictEqual(config.semtree?.root, 'i.bonsai');
        assert.deepStrictEqual(config.semtree?.include, ['i.bonsai']);
        assert.deepStrictEqual(config.semtree?.exclude, ['i.draft', 'i.archive']);
      });

      it('parses auth section', () => {
        const content = '[auth]\n'
                      + 'mode = "agent"\n'
                      + 'owner = "eli"\n'
                      + 'agent = "claude"\n'
                      + 'password = false\n';
        const config: TrugConfig = loadConfigFromString(content, '.toml');
        assert.strictEqual(config.auth?.mode, 'agent');
        assert.strictEqual(config.auth?.owner, 'eli');
        assert.strictEqual(config.auth?.agent, 'claude');
        assert.strictEqual(config.auth?.password, false);
      });

      it('parses format section', () => {
        const content = '[format]\n'
                      + 'case_title = "lower case"\n'
                      + 'case_file = "snake_case"\n'
                      + 'mkdn_bullet = "asterisk"\n'
                      + 'indent_kind = "tab"\n'
                      + 'indent_size = 4\n'
                      + 'attrs = "yaml"\n';
        const config: TrugConfig = loadConfigFromString(content, '.toml');
        assert.strictEqual(config.format?.case_title, 'lower case');
        assert.strictEqual(config.format?.case_file, 'snake_case');
        assert.strictEqual(config.format?.mkdn_bullet, 'asterisk');
        assert.strictEqual(config.format?.indent_kind, 'tab');
        assert.strictEqual(config.format?.indent_size, 4);
        assert.strictEqual(config.format?.attrs, 'yaml');
      });

      it('parses doc section with kind and state', () => {
        const content = '[doc.kind.default]\n'
                      + 'path = "/"\n'
                      + 'color = "#3e5c50"\n'
                      + '\n'
                      + '[doc.kind.template]\n'
                      + 'path = "/template/"\n'
                      + 'prefix = "t."\n'
                      + '\n'
                      + '[doc.kind.zombie]\n'
                      + 'icon = "x"\n'
                      + 'color = "#999"\n'
                      + '\n'
                      + '[doc.state.orphan]\n'
                      + 'color = ""\n';
        const config: TrugConfig = loadConfigFromString(content, '.toml');
        assert.strictEqual(config.doc?.kind?.default?.path, '/');
        assert.strictEqual(config.doc?.kind?.default?.color, '#3e5c50');
        assert.strictEqual(config.doc?.kind?.template?.prefix, 't.');
        assert.strictEqual(config.doc?.kind?.zombie?.icon, 'x');
        assert.strictEqual(config.doc?.kind?.zombie?.color, '#999');
        assert.strictEqual(config.doc?.state?.orphan?.color, '');
      });

      it('accepts legacy "emoji" key as an "icon" alias', () => {
        const content = '[doc.kind.zombie]\n'
                      + 'emoji = "🧟"\n'
                      + '\n'
                      + '[doc.state.stub]\n'
                      + 'emoji = "🌰"\n';
        const config: TrugConfig = loadConfigFromString(content, '.toml');
        assert.strictEqual(config.doc?.kind?.zombie?.icon, '🧟');
        assert.strictEqual(config.doc?.state?.stub?.icon, '🌰');
      });

      it('"icon" wins when both "icon" and legacy "emoji" are present', () => {
        const content = '[doc.kind.zombie]\n'
                      + 'icon = "🌱"\n'
                      + 'emoji = "🧟"\n';
        const config: TrugConfig = loadConfigFromString(content, '.toml');
        assert.strictEqual(config.doc?.kind?.zombie?.icon, '🌱');
      });

      it('migrates [doc.status] to [doc.state] with deprecation warning', () => {
        const warnSpy = sinon.spy(console, 'warn');
        const content = '[doc.status.orphan]\n'
                      + 'color = ""\n';

        const config: TrugConfig = loadConfigFromString(content, '.toml');
        assert.strictEqual(config.doc?.state?.orphan?.color, '');
        assert.ok(warnSpy.calledOnce);
        assert.ok(warnSpy.firstCall.args[0].includes('[doc.status]'));
        warnSpy.restore();
      });

      it('parses rel section', () => {
        const content = '[rel.kind.fam.parent]\n'
                      + 'sync = "hypernym"\n'
                      + '\n'
                      + '[rel.kind.fam.child]\n'
                      + 'sync = "hyponym"\n'
                      + '\n'
                      + '[rel.kind.ref]\n'
                      + 'sync = ["synonym", "antonym"]\n';
        const config: TrugConfig = loadConfigFromString(content, '.toml');
        assert.strictEqual(config.rel?.kind?.fam?.parent?.sync, 'hypernym');
        assert.strictEqual(config.rel?.kind?.fam?.child?.sync, 'hyponym');
        assert.deepStrictEqual(config.rel?.kind?.ref?.sync, ['synonym', 'antonym']);
      });

      it('parses attr section', () => {
        const content = '[attr]\n'
                      + 'title = "title"\n'
                      + 'def = "def"\n'
                      + 'tag = "tag"\n'
                      + 'open = "open"\n'
                      + '\n'
                      + '[attr.id]\n'
                      + 'alphabet = "abc"\n'
                      + 'size = 10\n'
                      + '\n'
                      + '[attr.update.timestamp]\n'
                      + 'create = "ctime"\n'
                      + 'modified = "mtime"\n';
        const config: TrugConfig = loadConfigFromString(content, '.toml');
        assert.strictEqual(config.attr?.title, 'title');
        assert.strictEqual(config.attr?.def, 'def');
        assert.strictEqual(config.attr?.tag, 'tag');
        assert.strictEqual(config.attr?.open, 'open');
        assert.strictEqual(config.attr?.id?.alphabet, 'abc');
        assert.strictEqual(config.attr?.id?.size, 10);
        assert.strictEqual(config.attr?.update?.timestamp?.create, 'ctime');
      });

      it('migrates [lint] to format with deprecation warning', () => {
        const warnSpy = sinon.spy(console, 'warn');
        const content = '[lint]\n'
                      + 'indent_kind = "tab"\n'
                      + 'indent_size = 4\n';
        const config: TrugConfig = loadConfigFromString(content, '.toml');
        // lint values migrated to format
        assert.strictEqual(config.format?.indent_kind, 'tab');
        assert.strictEqual(config.format?.indent_size, 4);
        // deprecation warning printed
        assert.ok(warnSpy.calledOnce);
        assert.ok(warnSpy.firstCall.args[0].includes('[lint]'));
        warnSpy.restore();
      });

      it('does not migrate [lint] if [format] already exists', () => {
        const warnSpy = sinon.spy(console, 'warn');
        const content = '[format]\n'
                      + 'indent_kind = "space"\n'
                      + 'indent_size = 2\n'
                      + '\n'
                      + '[lint]\n'
                      + 'indent_kind = "tab"\n'
                      + 'indent_size = 4\n';
        const config: TrugConfig = loadConfigFromString(content, '.toml');
        // format keeps its own values, lint not migrated
        assert.strictEqual(config.format?.indent_kind, 'space');
        assert.strictEqual(config.format?.indent_size, 2);
        assert.ok(!warnSpy.called);
        warnSpy.restore();
      });

      it('parses full config', () => {
        const content = '[garden]\n'
                      + 'title = "test-garden"\n'
                      + 'root = "root-node"\n'
                      + '\n'
                      + '[auth]\n'
                      + 'mode = "user"\n'
                      + '\n'
                      + '[format]\n'
                      + 'indent_kind = "space"\n'
                      + 'indent_size = 2\n'
                      + 'attrs = "caml"\n'
                      + '\n'
                      + '[doc.kind.default]\n'
                      + 'path = "/"\n'
                      + 'color = "#FF0000"\n'
                      + '\n'
                      + '[rel.kind.fam.parent]\n'
                      + 'sync = "broader"\n'
                      + '\n'
                      + '[attr.id]\n'
                      + 'size = 21\n';
        const config: TrugConfig = loadConfigFromString(content, '.toml');
        assert.strictEqual(config.garden?.title, 'test-garden');
        assert.strictEqual(config.auth?.mode, 'user');
        assert.strictEqual(config.format?.attrs, 'caml');
        assert.strictEqual(config.doc?.kind?.default?.color, '#FF0000');
        assert.strictEqual(config.rel?.kind?.fam?.parent?.sync, 'broader');
        assert.strictEqual(config.attr?.id?.size, 21);
      });

      it('returns empty object for empty string', () => {
        const config: TrugConfig = loadConfigFromString('', '.toml');
        assert.deepStrictEqual(config, {});
      });

    });

    describe('yaml', () => {

      it('parses garden section', () => {
        const content = 'garden:\n'
                      + '  title: my-garden\n'
                      + '  root: i.bonsai\n'
                      + '  index: file\n'
                      + '  confirm: true\n'
                      + '  save: auto\n';
        const config: TrugConfig = loadConfigFromString(content, '.yaml');
        assert.strictEqual(config.garden?.title, 'my-garden');
        assert.strictEqual(config.garden?.root, 'i.bonsai');
        assert.strictEqual(config.garden?.index, 'file');
        assert.strictEqual(config.garden?.confirm, true);
        assert.strictEqual(config.garden?.save, 'auto');
      });

      it('parses auth section', () => {
        const content = 'auth:\n'
                      + '  mode: agent\n'
                      + '  owner: eli\n'
                      + '  agent: claude\n'
                      + '  password: false\n';
        const config: TrugConfig = loadConfigFromString(content, '.yaml');
        assert.strictEqual(config.auth?.mode, 'agent');
        assert.strictEqual(config.auth?.owner, 'eli');
        assert.strictEqual(config.auth?.agent, 'claude');
        assert.strictEqual(config.auth?.password, false);
      });

      it('parses format section', () => {
        const content = 'format:\n'
                      + '  case_title: lower case\n'
                      + '  case_file: snake_case\n'
                      + '  mkdn_bullet: asterisk\n'
                      + '  indent_kind: tab\n'
                      + '  indent_size: 4\n'
                      + '  attrs: yaml\n';
        const config: TrugConfig = loadConfigFromString(content, '.yaml');
        assert.strictEqual(config.format?.case_title, 'lower case');
        assert.strictEqual(config.format?.case_file, 'snake_case');
        assert.strictEqual(config.format?.mkdn_bullet, 'asterisk');
        assert.strictEqual(config.format?.indent_kind, 'tab');
        assert.strictEqual(config.format?.indent_size, 4);
        assert.strictEqual(config.format?.attrs, 'yaml');
      });

      it('parses doc section with kind and state', () => {
        const content = 'doc:\n'
                      + '  kind:\n'
                      + '    default:\n'
                      + '      path: "/"\n'
                      + '      color: "#3e5c50"\n'
                      + '    template:\n'
                      + '      path: "/template/"\n'
                      + '      prefix: "t."\n'
                      + '    zombie:\n'
                      + '      icon: x\n'
                      + '      color: "#999"\n'
                      + '  state:\n'
                      + '    orphan:\n'
                      + '      color: ""\n';
        const config: TrugConfig = loadConfigFromString(content, '.yaml');
        assert.strictEqual(config.doc?.kind?.default?.path, '/');
        assert.strictEqual(config.doc?.kind?.default?.color, '#3e5c50');
        assert.strictEqual(config.doc?.kind?.template?.prefix, 't.');
        assert.strictEqual(config.doc?.kind?.zombie?.icon, 'x');
        assert.strictEqual(config.doc?.kind?.zombie?.color, '#999');
        assert.strictEqual(config.doc?.state?.orphan?.color, '');
      });

      it('migrates doc.status to doc.state with deprecation warning', () => {
        const warnSpy = sinon.spy(console, 'warn');
        const content = 'doc:\n'
                      + '  status:\n'
                      + '    orphan:\n'
                      + '      color: ""\n';
        const config: TrugConfig = loadConfigFromString(content, '.yaml');
        assert.strictEqual(config.doc?.state?.orphan?.color, '');
        assert.ok(warnSpy.calledOnce);
        assert.ok(warnSpy.firstCall.args[0].includes('[doc.status]'));
        warnSpy.restore();
      });

      it('parses rel section', () => {
        const content = 'rel:\n'
                      + '  kind:\n'
                      + '    fam:\n'
                      + '      parent:\n'
                      + '        sync: hypernym\n'
                      + '      child:\n'
                      + '        sync: hyponym\n'
                      + '    ref:\n'
                      + '      sync:\n'
                      + '        - synonym\n'
                      + '        - antonym\n';
        const config: TrugConfig = loadConfigFromString(content, '.yaml');
        assert.strictEqual(config.rel?.kind?.fam?.parent?.sync, 'hypernym');
        assert.strictEqual(config.rel?.kind?.fam?.child?.sync, 'hyponym');
        assert.deepStrictEqual(config.rel?.kind?.ref?.sync, ['synonym', 'antonym']);
      });

      it('parses attr section', () => {
        const content = 'attr:\n'
                      + '  title: title\n'
                      + '  def: def\n'
                      + '  tag: tag\n'
                      + '  open: open\n'
                      + '  id:\n'
                      + '    alphabet: abc\n'
                      + '    size: 10\n'
                      + '  update:\n'
                      + '    timestamp:\n'
                      + '      create: ctime\n'
                      + '      modified: mtime\n';
        const config: TrugConfig = loadConfigFromString(content, '.yaml');
        assert.strictEqual(config.attr?.title, 'title');
        assert.strictEqual(config.attr?.def, 'def');
        assert.strictEqual(config.attr?.tag, 'tag');
        assert.strictEqual(config.attr?.open, 'open');
        assert.strictEqual(config.attr?.id?.alphabet, 'abc');
        assert.strictEqual(config.attr?.id?.size, 10);
        assert.strictEqual(config.attr?.update?.timestamp?.create, 'ctime');
      });

      it('migrates lint to format in yaml', () => {
        const warnSpy = sinon.spy(console, 'warn');
        const content = 'lint:\n'
                      + '  indent_kind: tab\n'
                      + '  indent_size: 4\n';
        const config: TrugConfig = loadConfigFromString(content, '.yaml');
        assert.strictEqual(config.format?.indent_kind, 'tab');
        assert.strictEqual(config.format?.indent_size, 4);
        assert.ok(warnSpy.calledOnce);
        warnSpy.restore();
      });

      it('does not migrate lint if format already exists', () => {
        const warnSpy = sinon.spy(console, 'warn');
        const content = 'format:\n'
                      + '  indent_kind: space\n'
                      + '  indent_size: 2\n'
                      + 'lint:\n'
                      + '  indent_kind: tab\n'
                      + '  indent_size: 4\n';
        const config: TrugConfig = loadConfigFromString(content, '.yaml');
        assert.strictEqual(config.format?.indent_kind, 'space');
        assert.strictEqual(config.format?.indent_size, 2);
        assert.ok(!warnSpy.called);
        warnSpy.restore();
      });

      it('parses full config', () => {
        const content = 'garden:\n'
                      + '  title: test-garden\n'
                      + '  root: root-node\n'
                      + 'auth:\n'
                      + '  mode: user\n'
                      + 'format:\n'
                      + '  indent_kind: space\n'
                      + '  indent_size: 2\n'
                      + '  attrs: caml\n'
                      + 'doc:\n'
                      + '  kind:\n'
                      + '    default:\n'
                      + '      path: "/"\n'
                      + '      color: "#FF0000"\n'
                      + 'rel:\n'
                      + '  kind:\n'
                      + '    fam:\n'
                      + '      parent:\n'
                      + '        sync: broader\n'
                      + 'attr:\n'
                      + '  id:\n'
                      + '    size: 21\n';
        const config: TrugConfig = loadConfigFromString(content, '.yaml');
        assert.strictEqual(config.garden?.title, 'test-garden');
        assert.strictEqual(config.auth?.mode, 'user');
        assert.strictEqual(config.format?.attrs, 'caml');
        assert.strictEqual(config.doc?.kind?.default?.color, '#FF0000');
        assert.strictEqual(config.rel?.kind?.fam?.parent?.sync, 'broader');
        assert.strictEqual(config.attr?.id?.size, 21);
      });

      it('supports .yml extension', () => {
        const content = 'garden:\n'
                      + '  title: yml-garden\n';
        const config: TrugConfig = loadConfigFromString(content, '.yml');
        assert.strictEqual(config.garden?.title, 'yml-garden');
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
      // The defaults module used to call fs.readFileSync at the top level,
      // which crashes in browser contexts.  Verify the source no longer
      // imports the fs module.
      const defaultsSrc = fs.readFileSync(
        path.join(__dirname, '..', 'src', 'lib', 'defaults.ts'),
        'utf8',
      );
      assert.ok(
        !defaultsSrc.includes("import fs"),
        'defaults.ts should not import fs',
      );
      assert.ok(
        !defaultsSrc.includes("require('fs')"),
        'defaults.ts should not require fs',
      );
    });

    it('loadConfigFromString works without filesystem access', () => {
      // Stub fs.readFileSync and fs.existsSync to throw — loadConfigFromString
      // must not touch the filesystem at all.
      const readStub = sinon.stub(fs, 'readFileSync').throws(new Error('fs.readFileSync called'));
      const existsStub = sinon.stub(fs, 'existsSync').throws(new Error('fs.existsSync called'));
      try {
        const content = '[garden]\ntitle = "browser-safe"\n';
        const config: TrugConfig = loadConfigFromString(content, '.toml');
        assert.strictEqual(config.garden?.title, 'browser-safe');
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
      const filePath = path.join(tmpDir, 'config.toml');
      const content = '[garden]\n'
                    + 'title = "file-test"\n'
                    + 'root = "i.bonsai"\n';
      fs.writeFileSync(filePath, content);
      const config: TrugConfig = loadConfig(filePath);
      assert.strictEqual(config.garden?.title, 'file-test');
    });

    it('loads yaml file from path', () => {
      const filePath = path.join(tmpDir, 'config.yaml');
      const content = 'garden:\n'
                    + '  title: yaml-test\n'
                    + '  root: i.bonsai\n';
      fs.writeFileSync(filePath, content);
      const config: TrugConfig = loadConfig(filePath);
      assert.strictEqual(config.garden?.title, 'yaml-test');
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

    it('loadConfigFromString works without filesystem access', () => {
      const tomlStr: string = '[garden]\nroot = "i.test"\n';
      const config: TrugConfig = loadConfigFromString(tomlStr, '.toml');
      assert.strictEqual(config.garden?.root, 'i.test');
    });

  });

});
