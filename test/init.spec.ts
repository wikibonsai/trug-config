// Executable specification for knowledge base initialization.
//
// This file documents the full init flow. Each describe/it block is both
// a test and a description of intended behavior. If you're looking for
// "how does init work?" — read this file top to bottom.
//
// Consumers:
//   - tendr-cli   (src/cmds/init.ts)  — readline-sync prompts
//   - vscode-tendr (src/util/init.ts) — VS Code quickpicks / input boxes
//
// Each consumer collects answers via its own UI, then calls scaffold().

import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import os from 'os';

import {
  buildConfig,
  buildConfigToml,
  buildConfigYaml,
  configExt,
  configFilename,
  parseRegistry,
  scaffold,
} from '../src/node';

import type { InitAnswers, RegistryEntry } from '../src/node';


// -- helpers --------------------------------------------------------------

function makeAnswers(overrides?: Partial<InitAnswers>): InitAnswers {
  return {
    mode: 'user',
    owner: 'name',
    agent: undefined,
    root: 'i.bonsai',
    attrs: 'caml',
    configFormat: 'toml',
    starter: 'none',
    ...overrides,
  };
}

// =========================================================================
// 1. Collect answers
// =========================================================================
//
// The consumer presents prompts and builds an InitAnswers object.
// This step is UI-specific (CLI, VS Code, etc.) — trug only defines
// the shape. The prompts, in order:
//
//   1. Mode:          "person" or "ai"        → auth.mode ("user" | "agent")
//   2. Owner name:    free text               → auth.owner
//   3. Agent name:    free text (agent only)  → auth.agent
//   4. Root concept:  free text               → garden.root (default: "i.bonsai")
//   5. Attr format:   "caml" or "yaml"        → format.attrs
//   6. Config format: "toml" or "yaml"        → file extensions (.toml | .yaml)
//   7. Starter:       "none" or registry name → fetch from garden-beds after scaffold

describe('1. InitAnswers — the contract between consumer and scaffold', () => {

  it('user mode: 6 prompts (no agent name question)', () => {
    // Prompt sequence for "person" mode:
    //
    //   prompt 1 — "person"      → mode: "user"
    //   prompt 2 — "name"        → owner: "name"
    //              (skip #3)       agent: undefined
    //   prompt 4 — "" (default)  → root: "i.bonsai"
    //   prompt 5 — "caml"        → attrs: "caml"
    //   prompt 6 — "toml"        → configFormat: "toml"
    //   prompt 7 — "none"        → starter: "none"
    //
    const answers: InitAnswers = {
      mode: 'user',
      owner: 'name',
      agent: undefined,
      root: 'i.bonsai',
      attrs: 'caml',
      configFormat: 'toml',
      starter: 'none',
    };
    assert.strictEqual(answers.mode, 'user');
    assert.strictEqual(answers.owner, 'name');
    assert.strictEqual(answers.agent, undefined);
    assert.strictEqual(answers.root, 'i.bonsai');
    assert.strictEqual(answers.attrs, 'caml');
    assert.strictEqual(answers.configFormat, 'toml');
    assert.strictEqual(answers.starter, 'none');
  });

  it('agent mode: 7 prompts (includes agent name question)', () => {
    // Prompt sequence for "ai" mode:
    //
    //   prompt 1 — "ai"          → mode: "agent"
    //   prompt 2 — "name"      → owner: "name"
    //   prompt 3 — "claude"      → agent: "claude"
    //   prompt 4 — "i.root"      → root: "i.root"
    //   prompt 5 — "yaml"        → attrs: "yaml"
    //   prompt 6 — "yaml"        → configFormat: "yaml"
    //   prompt 7 — "agent/minima"→ starter: "agent/minima"
    //
    const answers: InitAnswers = {
      mode: 'agent',
      owner: 'name',
      agent: 'claude',
      root: 'i.root',
      attrs: 'yaml',
      configFormat: 'yaml',
      starter: 'agent/minima',
    };
    assert.strictEqual(answers.mode, 'agent');
    assert.strictEqual(answers.owner, 'name');
    assert.strictEqual(answers.agent, 'claude');
    assert.strictEqual(answers.root, 'i.root');
    assert.strictEqual(answers.attrs, 'yaml');
    assert.strictEqual(answers.configFormat, 'yaml');
    assert.strictEqual(answers.starter, 'agent/minima');
  });

});

// =========================================================================
// 2. Scaffold — write files to disk
// =========================================================================
//
// scaffold(dir, answers) creates:
//
//   dir/
//   ├── config.toml (or .yaml)   — garden config built from answers
//   ├── t.doc.toml  (or .yaml)   — default doctype definitions (from almanac)
//   ├── t.rel.toml  (or .yaml)   — default reltype definitions (from almanac)
//   ├── index/
//   │   └── <root>.md            — root index file with title attr
//   └── entries/                  — empty, ready for content

describe('2. scaffold() — write files to disk', () => {

  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'trug-init-test-'));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  // -- 2a. config file ----------------------------------------------------

  describe('2a. config file (config.toml or config.yaml)', () => {

    it('creates config.toml by default', () => {
      scaffold(tmpDir, makeAnswers());
      assert.ok(fs.existsSync(path.join(tmpDir, 'config.toml')));
    });

    it('config contains garden.root from answers', () => {
      scaffold(tmpDir, makeAnswers({ root: 'i.root' }));
      const content: string = fs.readFileSync(path.join(tmpDir, 'config.toml'), 'utf8');
      assert.ok(content.includes('root = "i.root"'));
    });

    it('config contains auth.mode and auth.owner', () => {
      scaffold(tmpDir, makeAnswers({ mode: 'user', owner: 'name' }));
      const content: string = fs.readFileSync(path.join(tmpDir, 'config.toml'), 'utf8');
      assert.ok(content.includes('mode = "user"'));
      assert.ok(content.includes('owner = "name"'));
    });

    it('agent mode includes auth.agent', () => {
      scaffold(tmpDir, makeAnswers({ mode: 'agent', owner: 'name', agent: 'claude' }));
      const content: string = fs.readFileSync(path.join(tmpDir, 'config.toml'), 'utf8');
      assert.ok(content.includes('mode = "agent"'));
      assert.ok(content.includes('agent = "claude"'));
    });

    it('user mode omits auth.agent', () => {
      scaffold(tmpDir, makeAnswers());
      const content: string = fs.readFileSync(path.join(tmpDir, 'config.toml'), 'utf8');
      assert.ok(!content.includes('agent'));
    });

    it('yaml attrs adds [format] section with attrs = "yaml"', () => {
      scaffold(tmpDir, makeAnswers({ attrs: 'yaml' }));
      const content: string = fs.readFileSync(path.join(tmpDir, 'config.toml'), 'utf8');
      assert.ok(content.includes('[format]'));
      assert.ok(content.includes('attrs = "yaml"'));
    });

    it('caml attrs (default) omits [format] section', () => {
      scaffold(tmpDir, makeAnswers({ attrs: 'caml' }));
      const content: string = fs.readFileSync(path.join(tmpDir, 'config.toml'), 'utf8');
      assert.ok(!content.includes('[format]'));
    });

    it('configFormat: yaml creates config.yaml instead of config.toml', () => {
      scaffold(tmpDir, makeAnswers({ configFormat: 'yaml' }));
      assert.ok(fs.existsSync(path.join(tmpDir, 'config.yaml')));
      assert.ok(!fs.existsSync(path.join(tmpDir, 'config.toml')));
    });

    it('yaml config uses yaml syntax', () => {
      scaffold(tmpDir, makeAnswers({ configFormat: 'yaml' }));
      const content: string = fs.readFileSync(path.join(tmpDir, 'config.yaml'), 'utf8');
      assert.ok(content.includes('garden:'));
      assert.ok(content.includes('  root: i.bonsai'));
    });

  });

  // -- 2b. doctype + reltype manifests ------------------------------------

  describe('2b. doctype and reltype manifests (t.doc, t.rel)', () => {

    it('creates t.doc.toml with default doctypes from almanac', () => {
      scaffold(tmpDir, makeAnswers());
      const fp: string = path.join(tmpDir, 't.doc.toml');
      assert.ok(fs.existsSync(fp));
      const content: string = fs.readFileSync(fp, 'utf8');
      assert.ok(content.includes('type_tree'));
      assert.ok(content.includes('[index]'));
      assert.ok(content.includes('[entry]'));
    });

    it('creates t.rel.toml with default reltypes from almanac', () => {
      scaffold(tmpDir, makeAnswers());
      const fp: string = path.join(tmpDir, 't.rel.toml');
      assert.ok(fs.existsSync(fp));
      const content: string = fs.readFileSync(fp, 'utf8');
      assert.ok(content.includes('types'));
    });

    it('configFormat: yaml creates t.doc.yaml and t.rel.yaml', () => {
      scaffold(tmpDir, makeAnswers({ configFormat: 'yaml' }));
      assert.ok(fs.existsSync(path.join(tmpDir, 't.doc.yaml')));
      assert.ok(fs.existsSync(path.join(tmpDir, 't.rel.yaml')));
      assert.ok(!fs.existsSync(path.join(tmpDir, 't.doc.toml')));
    });

  });

  // -- 2c. directories ----------------------------------------------------

  describe('2c. directories (index/, entries/)', () => {

    it('creates index/ and entries/ matching default doctype paths', () => {
      scaffold(tmpDir, makeAnswers());
      assert.ok(fs.existsSync(path.join(tmpDir, 'index')));
      assert.ok(fs.existsSync(path.join(tmpDir, 'entries')));
    });

    it('creates the target directory if it does not exist', () => {
      const subDir: string = path.join(tmpDir, 'nested', 'kb');
      scaffold(subDir, makeAnswers());
      assert.ok(fs.existsSync(path.join(subDir, 'config.toml')));
    });

  });

  // -- 2d. root index file ------------------------------------------------

  describe('2d. root index file (index/<root>.md)', () => {

    it('creates root index file in index/ directory', () => {
      scaffold(tmpDir, makeAnswers());
      assert.ok(fs.existsSync(path.join(tmpDir, 'index', 'i.bonsai.md')));
    });

    it('root file has title attr derived from root name (strips prefix)', () => {
      // "i.bonsai" → title "bonsai"
      scaffold(tmpDir, makeAnswers({ root: 'i.bonsai' }));
      const content: string = fs.readFileSync(path.join(tmpDir, 'index', 'i.bonsai.md'), 'utf8');
      assert.ok(content.includes('title'));
      assert.ok(content.includes('bonsai'));
    });

    it('caml attrs: title uses `: title :: <name>` syntax', () => {
      scaffold(tmpDir, makeAnswers({ attrs: 'caml' }));
      const content: string = fs.readFileSync(path.join(tmpDir, 'index', 'i.bonsai.md'), 'utf8');
      assert.ok(content.includes(': title :: bonsai'));
    });

    it('yaml attrs: title uses yaml frontmatter', () => {
      scaffold(tmpDir, makeAnswers({ attrs: 'yaml' }));
      const content: string = fs.readFileSync(path.join(tmpDir, 'index', 'i.bonsai.md'), 'utf8');
      assert.ok(content.startsWith('---\n'));
      assert.ok(content.includes('title: bonsai'));
    });

    it('custom root name creates the right file', () => {
      scaffold(tmpDir, makeAnswers({ root: 'i.root' }));
      assert.ok(fs.existsSync(path.join(tmpDir, 'index', 'i.root.md')));
      assert.ok(!fs.existsSync(path.join(tmpDir, 'index', 'i.bonsai.md')));
    });

    it('root file references concept entry in semtree list', () => {
      scaffold(tmpDir, makeAnswers());
      const content: string = fs.readFileSync(path.join(tmpDir, 'index', 'i.bonsai.md'), 'utf8');
      assert.ok(content.includes('- [[concept]]'));
    });

  });

  // -- 2e. starter entry --------------------------------------------------

  describe('2e. starter entry (entries/concept.md)', () => {

    it('creates concept.md in entries/', () => {
      scaffold(tmpDir, makeAnswers());
      assert.ok(fs.existsSync(path.join(tmpDir, 'entries', 'concept.md')));
    });

    it('concept has title, tldr, and hypernym attrs', () => {
      scaffold(tmpDir, makeAnswers());
      const content: string = fs.readFileSync(path.join(tmpDir, 'entries', 'concept.md'), 'utf8');
      assert.ok(content.includes('title'));
      assert.ok(content.includes('tldr'));
      assert.ok(content.includes('hypernym'));
    });

    it('concept hypernym points to root', () => {
      scaffold(tmpDir, makeAnswers({ root: 'i.bonsai' }));
      const content: string = fs.readFileSync(path.join(tmpDir, 'entries', 'concept.md'), 'utf8');
      assert.ok(content.includes('[[i.bonsai]]'));
    });

    it('caml attrs format', () => {
      scaffold(tmpDir, makeAnswers({ attrs: 'caml' }));
      const content: string = fs.readFileSync(path.join(tmpDir, 'entries', 'concept.md'), 'utf8');
      assert.ok(content.includes(': title    :: Concept'));
      assert.ok(content.includes(': hypernym :: [[i.bonsai]]'));
    });

    it('yaml attrs format', () => {
      scaffold(tmpDir, makeAnswers({ attrs: 'yaml' }));
      const content: string = fs.readFileSync(path.join(tmpDir, 'entries', 'concept.md'), 'utf8');
      assert.ok(content.startsWith('---\n'));
      assert.ok(content.includes('title: Concept'));
      assert.ok(content.includes('hypernym:'));
    });

    it('custom root name in hypernym', () => {
      scaffold(tmpDir, makeAnswers({ root: 'i.root' }));
      const content: string = fs.readFileSync(path.join(tmpDir, 'entries', 'concept.md'), 'utf8');
      assert.ok(content.includes('[[i.root]]'));
    });

  });

});

// =========================================================================
// 3. Starter registry — list available starters from garden-beds
// =========================================================================
//
// Starters live at github.com/wikibonsai/garden-beds. A top-level
// registry.toml lists them. parseRegistry() parses it into RegistryEntry[].
// Each starter also has an init.toml manifest (name, description, audience,
// license).
//
// After scaffolding, the consumer downloads the starter's files into the
// same directory — skipping config.toml, config.yaml, and init.toml
// (the scaffold already wrote a config from the user's answers).

describe('3. parseRegistry() — list available starters', () => {

  it('parses a single [[bed]] entry', () => {
    const content = '[[bed]]\n'
                  + 'name = "minima"\n'
                  + 'description = "Minimal starter"\n'
                  + 'audience = "both"\n';
    const entries: RegistryEntry[] = parseRegistry(content);
    assert.strictEqual(entries.length, 1);
    assert.strictEqual(entries[0].name, 'minima');
    assert.strictEqual(entries[0].description, 'Minimal starter');
    assert.strictEqual(entries[0].audience, 'both');
  });

  it('parses multiple entries', () => {
    const content = '[[bed]]\n'
                  + 'name = "agent/minima"\n'
                  + 'description = "Agent starter"\n'
                  + 'audience = "agent"\n'
                  + '\n'
                  + '[[bed]]\n'
                  + 'name = "minima"\n'
                  + 'description = "User starter"\n'
                  + 'audience = "both"\n';
    const entries: RegistryEntry[] = parseRegistry(content);
    assert.strictEqual(entries.length, 2);
    assert.strictEqual(entries[0].name, 'agent/minima');
    assert.strictEqual(entries[1].name, 'minima');
  });

  it('skips comment lines', () => {
    const content = '## comment\n'
                  + '[[bed]]\n'
                  + 'name = "x"\n'
                  + 'description = "y"\n'
                  + 'audience = "user"\n';
    const entries: RegistryEntry[] = parseRegistry(content);
    assert.strictEqual(entries.length, 1);
  });

  it('returns empty for empty string', () => {
    assert.deepStrictEqual(parseRegistry(''), []);
  });

  it('returns empty for content with no [[bed]] sections', () => {
    assert.deepStrictEqual(parseRegistry('name = "orphan"\n'), []);
  });

});

// =========================================================================
// Config helpers — building config strings, file extensions
// =========================================================================

describe('config helpers', () => {

  describe('configExt() — file extension for a config format', () => {

    it('toml → .toml', () => {
      assert.strictEqual(configExt('toml'), '.toml');
    });

    it('yaml → .yaml', () => {
      assert.strictEqual(configExt('yaml'), '.yaml');
    });

  });

  describe('configFilename() — full filename for a config base + format', () => {

    it('config + toml → config.toml', () => {
      assert.strictEqual(configFilename('config', 'toml'), 'config.toml');
    });

    it('config + yaml → config.yaml', () => {
      assert.strictEqual(configFilename('config', 'yaml'), 'config.yaml');
    });

    it('t.doc + toml → t.doc.toml', () => {
      assert.strictEqual(configFilename('t.doc', 'toml'), 't.doc.toml');
    });

    it('t.rel + yaml → t.rel.yaml', () => {
      assert.strictEqual(configFilename('t.rel', 'yaml'), 't.rel.yaml');
    });

  });

  describe('buildConfigToml() — generate TOML config string', () => {

    it('user mode with defaults', () => {
      const result: string = buildConfigToml(makeAnswers());
      assert.ok(result.includes('[garden]'));
      assert.ok(result.includes('root = "i.bonsai"'));
      assert.ok(result.includes('[auth]'));
      assert.ok(result.includes('mode = "user"'));
      assert.ok(result.includes('password = false'));
    });

    it('agent mode includes agent field', () => {
      const result: string = buildConfigToml(makeAnswers({ mode: 'agent', agent: 'claude' }));
      assert.ok(result.includes('agent = "claude"'));
    });

    it('user mode omits agent field', () => {
      const result: string = buildConfigToml(makeAnswers());
      assert.ok(!result.includes('agent'));
    });

  });

  describe('buildConfigYaml() — generate YAML config string', () => {

    it('user mode with defaults', () => {
      const result: string = buildConfigYaml(makeAnswers());
      assert.ok(result.includes('garden:'));
      assert.ok(result.includes('  root: i.bonsai'));
      assert.ok(result.includes('auth:'));
      assert.ok(result.includes('  mode: user'));
      assert.ok(result.includes('  password: false'));
    });

    it('agent mode includes agent field', () => {
      const result: string = buildConfigYaml(makeAnswers({ mode: 'agent', agent: 'claude' }));
      assert.ok(result.includes('  agent: claude'));
    });

  });

  describe('buildConfig() — dispatches to toml or yaml builder', () => {

    it('toml format', () => {
      const answers: InitAnswers = makeAnswers({ configFormat: 'toml' });
      assert.strictEqual(buildConfig(answers), buildConfigToml(answers));
    });

    it('yaml format', () => {
      const answers: InitAnswers = makeAnswers({ configFormat: 'yaml' });
      assert.strictEqual(buildConfig(answers), buildConfigYaml(answers));
    });

  });

});
