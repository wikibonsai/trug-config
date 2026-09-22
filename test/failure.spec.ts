import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import os from 'os';

import { loadConfigFromString, validateFormatValues } from '../src/index';
import { loadConfig } from '../src/node';

import type { CheckResult, TrugConfig } from '../src/index';


// failure tier: every error branch gets a test that forces it.
// evidence: _roadmap/audit--error-masking-2026-09.md ## base libs — load-fs.ts
// swallows fs read failures ({}), init.ts swallows registry-toml parse
// failures ([]); error detail dropped either way. the fix (errors-as-data,
// CheckMessage shape) is deferred to release-pass § 4; the pending specs below
// pin the DESIRED post-fix behavior, the green specs pin what is already
// well-defined (parse errors are NOT swallowed).

describe('failure', () => {

  describe('loadConfigFromString()', () => {

    it('malformed toml; parse error propagates (throws; not swallowed)', () => {
      assert.throws(() => loadConfigFromString('[garden\ntitle=', '.toml'));
    });

    it('malformed yaml; parse error propagates (throws; not swallowed)', () => {
      assert.throws(() => loadConfigFromString('garden:\n  title: "unclosed\n bad', '.yaml'));
    });

  });

  describe('loadConfig() (fs)', () => {

    let tmpDir: string;

    beforeEach(() => {
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'trug-failure-'));
    });

    afterEach(() => {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    });

    it('readable file; malformed toml; parse error propagates (fs catch does not swallow parse errors)', () => {
      const filePath: string = path.join(tmpDir, 'config.toml');
      fs.writeFileSync(filePath, '[garden\ntitle=');
      assert.throws(() => loadConfig(filePath));
    });

    it('readable file; malformed yaml; parse error propagates (fs catch does not swallow parse errors)', () => {
      const filePath: string = path.join(tmpDir, 'config.yaml');
      fs.writeFileSync(filePath, 'garden:\n  title: "unclosed\n bad');
      assert.throws(() => loadConfig(filePath));
    });

    // masked site: load-fs.ts ~23 — readFileSync catch → `{}`;
    // an unreadable config is indistinguishable from an empty one.
    // desired shape (release-pass § 4): `{ data, errors: CheckMessage[] }`.
    it('load-fs; loadConfig; unreadable file; returns errors[] with fs error detail (not bare {})');

  });

  describe('init', () => {

    // masked site: init.ts ~24 — toml.parse catch → `[]`;
    // a malformed registry is indistinguishable from an empty one.
    // desired shape (release-pass § 4): `{ data, errors: CheckMessage[] }`.
    it('init; parseRegistry; malformed registry toml; returns errors[] with parse error detail (not bare [])');

  });

  // gap-fill for validateFormatValues: `header` was the one enum field with no
  // bad-input test; plus pin that errors accumulate (collected, not first-error)

  describe('validateFormatValues() (failure-tier gaps)', () => {

    it('invalid header', () => {
      const config: TrugConfig = {
        format: { header: 'kebab-case' as any },
      };
      const result: CheckResult = validateFormatValues(config);
      assert.strictEqual(result.errors.length, 1);
      assert.strictEqual(result.errors[0].rule, 'format-header');
    });

    it('multiple invalid fields; every error collected (not first-error)', () => {
      const config: TrugConfig = {
        format: {
          case_title: 'YELLING CASE' as any,
          header: 'nope' as any,
          indent_kind: 'emoji' as any,
          indent_size: 0,
          mkdn_bullet: 'arrow' as any,
          attrs: 'json' as any,
        },
      };
      const result: CheckResult = validateFormatValues(config);
      assert.strictEqual(result.errors.length, 6);
      const rules: string[] = result.errors.map((e) => e.rule);
      assert.ok(rules.includes('format-case-title'));
      assert.ok(rules.includes('format-header'));
      assert.ok(rules.includes('format-indent-kind'));
      assert.ok(rules.includes('format-indent-size'));
      assert.ok(rules.includes('format-mkdn-bullet'));
      assert.ok(rules.includes('format-attrs'));
    });

  });

});
