/**
 * API use cases — the flows a consumer (tendr-app settings, tendr-cli init/doctor)
 * actually strings together across the public surface. unit/ proves each function;
 * these prove the FLOWS: plant → load → validate → read, edit → patch → reload,
 * bad value → collected errors + guarded accessors, and config-driven membership.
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
  getSemtreeRoot,
  getVaultScope,
  setField,
  setSubField,
  setSubFieldBool,
  readSubField,
  isVaultMember,
} from '../../src/index';

import type { CheckResult, TrugConfig } from '../../src/index';


describe('api: config lifecycle', () => {

  it('plant → load → validate → read: a fresh vault config works end-to-end', () => {
    // plant: the commented template is what `tendr init` writes to disk
    const config: TrugConfig = loadConfigFromString(DEFAULT_CONFIG_TOML, '.toml');
    // the planted text and the compiled defaults can never skew
    assert.deepStrictEqual(config, DEFAULT_CONFIG);
    // validate: the shipped defaults are clean
    const result: CheckResult = check(config);
    assert.deepStrictEqual(result.errors, []);
    // read: accessors answer the planted values
    assert.strictEqual(getAttrEngine(config), 'caml');
    assert.deepStrictEqual(getCamlFormat(config), { space: 'pretty', prefix: true, list: 'mkdn' });
    assert.strictEqual(getSemtreeRoot(config), 'i.root');
  });

  it('edit → patch → reload: a settings-ui edit lands in the file and round-trips', () => {
    const original: string = DEFAULT_CONFIG_TOML;
    const config: TrugConfig = loadConfigFromString(original, '.toml');
    // the settings ui edits the OBJECT (string + nested + boolean paths)...
    setField(config, 'semtree', 'root', 'i.bonsai');
    setSubField(config, 'attr', 'caml', 'space', 'pad');
    setSubFieldBool(config, 'attr', 'caml', 'prefix', false);
    // ...and patches the FILE (comment-preserving), then the next session reloads it
    const patched: string = patchConfigString(original, config, 'toml');
    const reloaded: TrugConfig = loadConfigFromString(patched, '.toml');
    assert.strictEqual(getSemtreeRoot(reloaded), 'i.bonsai');
    assert.deepStrictEqual(getCamlFormat(reloaded), { space: 'pad', prefix: false, list: 'mkdn' });
    assert.strictEqual(readSubField(reloaded, 'attr', 'caml', 'space'), 'pad');
    // the planted comments survive the patch (it edits values, not the template)
    assert.match(patched, /# "caml" \| "yaml"/);
  });

  it('bad values → collected errors, while accessors still answer enum-guarded defaults', () => {
    const config: TrugConfig = loadConfigFromString(
      '[lint]\ncase_file = "sPoNgEcAsE"\n[attr.caml]\nspace = "loose"\n', '.toml');
    // doctor-style: every violation collected, not first-error
    const result: CheckResult = check(config);
    assert.deepStrictEqual(
      result.errors.map((e: { rule: string }): string => e.rule).sort(),
      ['attr-caml-space', 'lint-case-file'],
    );
    // the app keeps running meanwhile: the accessor guards back to the default
    assert.strictEqual(getCamlFormat(config).space, 'pretty');
  });

  it('config-driven membership: [vault] include/exclude decides what enters processing', () => {
    const config: TrugConfig = loadConfigFromString(
      "[vault]\nexclude = ['config.toml', 'drafts/*']\ninclude = ['drafts/keep.md']\n", '.toml');
    const scope = getVaultScope(config);
    assert.strictEqual(isVaultMember('notes/idea.md', scope), true);
    assert.strictEqual(isVaultMember('config.toml', scope), false);
    assert.strictEqual(isVaultMember('drafts/wip.md', scope), false);
    // include re-admits a file an exclude would drop (Jekyll-style)
    assert.strictEqual(isVaultMember('drafts/keep.md', scope), true);
  });

  it('yaml speaks the same api: load, validate, accessors are format-transparent', () => {
    const config: TrugConfig = loadConfigFromString(
      'attr:\n  engine: yaml\n  caml:\n    space: pad\nsemtree:\n  root: i.bonsai\n', '.yaml');
    assert.deepStrictEqual(check(config).errors, []);
    assert.strictEqual(getAttrEngine(config), 'yaml');
    assert.strictEqual(getCamlFormat(config).space, 'pad');
    assert.strictEqual(getSemtreeRoot(config), 'i.bonsai');
    // and dumps back out as yaml
    assert.match(dumpConfigToString(config, 'yaml'), /engine: yaml/);
  });

});
