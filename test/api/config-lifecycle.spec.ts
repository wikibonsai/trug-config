/**
 * API use cases: the flows a consumer strings together across the public surface:
 * plant → load → validate → read, edit → patch → reload,
 * bad value → collected errors + guarded accessors, and config-driven vault scope
 */
import assert from 'node:assert/strict';

import {
  DEFAULT_CONFIG,
  DEFAULT_CONFIG_TOML,
  loadConfigFromString,
  dumpConfigToString,
  patchConfigString,
  check,
  getAttrEngine,
  getCamlFormat,
  getKnowtreeRoot,
  getVaultScope,
  readField,
  setField,
  setFieldBool,
  inVault,
} from '../../src/index';

import type { CheckResult, TrugConfig } from '../../src/index';


describe('api: config lifecycle', () => {

  it('plant → load → validate → read: a fresh vault config works end-to-end', () => {
    // plant: the commented template is what a new vault gets
    const config: TrugConfig = loadConfigFromString('.toml', DEFAULT_CONFIG_TOML);
    // the planted text and the compiled defaults can never skew
    assert.deepStrictEqual(config, DEFAULT_CONFIG);
    // validate: the shipped defaults are clean
    const result: CheckResult = check(config);
    assert.deepStrictEqual(result.errors, []);
    // read: accessors answer the planted values
    assert.strictEqual(getAttrEngine(config), 'caml');
    assert.deepStrictEqual(getCamlFormat(config), { space: 'pretty', prefix: true, list: 'mkdn' });
    assert.strictEqual(getKnowtreeRoot(config), 'i.root');
  });

  it('edit → patch → reload: a settings-ui edit lands in the file and round-trips', () => {
    const original: string = DEFAULT_CONFIG_TOML;
    const config: TrugConfig = loadConfigFromString('.toml', original);
    // the settings ui edits the OBJECT (string + nested + boolean paths)...
    setField('root', 'i.bonsai', 'knowtree', config);
    setField('space', 'pad', 'attr.caml', config);
    setFieldBool('prefix', false, 'attr.caml', config);
    // ...and patches the FILE (comment-preserving), then the next session reloads it
    const patched: string = patchConfigString(original, config, 'toml');
    const reloaded: TrugConfig = loadConfigFromString('.toml', patched);
    assert.strictEqual(getKnowtreeRoot(reloaded), 'i.bonsai');
    assert.deepStrictEqual(getCamlFormat(reloaded), { space: 'pad', prefix: false, list: 'mkdn' });
    assert.strictEqual(readField('space', 'attr.caml', reloaded), 'pad');
    // the planted comments survive the patch (it edits values, not the template)
    assert.match(patched, /# "caml" \| "yaml"/);
  });

  it('bad values → collected errors, while accessors still answer enum-guarded defaults', () => {
    const config: TrugConfig = loadConfigFromString(
      '.toml',
      '[lint]\n'
    + 'case_file = "sPoNgEcAsE"\n'
    + '[attr.caml]\n'
    + 'space = "loose"\n',
    );
    // doctor-style: every violation collected, not first-error
    const result: CheckResult = check(config);
    assert.deepStrictEqual(
      result.errors.map((e: { rule: string }): string => e.rule).sort(),
      ['attr-caml-space', 'lint-case-file'],
    );
    // the app keeps running meanwhile: the accessor guards back to the default
    assert.strictEqual(getCamlFormat(config).space, 'pretty');
  });

  it('config-driven vault scope: [vault] include/exclude decides what enters processing', () => {
    const config: TrugConfig = loadConfigFromString(
      '.toml',
      '[vault]\n'
    + "exclude = ['config.toml', 'drafts/*']\n"
    + "include = ['drafts/keep.md']\n",
    );
    const scope = getVaultScope(config);
    assert.strictEqual(inVault('notes/idea.md', scope), true);
    assert.strictEqual(inVault('config.toml', scope), false);
    assert.strictEqual(inVault('drafts/wip.md', scope), false);
    // include re-admits a file an exclude would drop (gitignore negation)
    assert.strictEqual(inVault('drafts/keep.md', scope), true);
  });

  it('yaml speaks the same api: load, validate, accessors are format-transparent', () => {
    const config: TrugConfig = loadConfigFromString(
      '.yaml',
      'attr:\n'
    + '  engine: yaml\n'
    + '  caml:\n'
    + '    space: pad\n'
    + 'knowtree:\n'
    + '  root: i.bonsai\n',
    );
    assert.deepStrictEqual(check(config).errors, []);
    assert.strictEqual(getAttrEngine(config), 'yaml');
    assert.strictEqual(getCamlFormat(config).space, 'pad');
    assert.strictEqual(getKnowtreeRoot(config), 'i.bonsai');
    // and dumps back out as yaml
    assert.match(dumpConfigToString(config, 'yaml'), /engine: yaml/);
  });

});
