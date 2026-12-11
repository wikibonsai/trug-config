import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import os from 'os';

import { loadConfigFromString, validateFormatValues } from '../../src/index';
import { loadConfig } from '../../src/index';
import { parseRegistry } from '../../src/index';

import type { CheckResult, RegistryResult, TrugConfig } from '../../src/index';


// failure tier: every error branch gets a test that forces it.

describe('failure', () => {

  describe('loadConfigFromString()', () => {

    it('malformed toml; parse error propagates (throws; not swallowed)', () => {
      assert.throws(() => loadConfigFromString(
        '.toml',
        '[vault\n'
      + 'title=',
      ));
    });

    it('malformed yaml; parse error propagates (throws; not swallowed)', () => {
      assert.throws(() => loadConfigFromString(
        '.yaml',
        'vault:\n'
      + '  title: "unclosed\n'
      + ' bad',
      ));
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

    it('readable file; malformed toml; parse error propagates past the fs catch', () => {
      const filePath: string = path.join(tmpDir, 'config.toml');
      fs.writeFileSync(
        filePath,
        '[vault\n'
      + 'title=',
      );
      assert.throws(() => loadConfig(filePath));
    });

    it('readable file; malformed yaml; parse error propagates past the fs catch', () => {
      const filePath: string = path.join(tmpDir, 'config.yaml');
      fs.writeFileSync(
        filePath,
        'vault:\n'
      + '  title: "unclosed\n'
      + ' bad',
      );
      assert.throws(() => loadConfig(filePath));
    });

    it('present but unreadable; returns errors[] naming the file with the fs detail', () => {
      const r = loadConfig(tmpDir); // a folder: exists, readFileSync raises EISDIR
      assert.deepStrictEqual(r.data, {});
      assert.strictEqual(r.errors.length, 1);
      assert.strictEqual(r.errors[0].rule, 'unreadable');
      assert.ok(r.errors[0].message.includes(tmpDir));
      assert.ok(r.errors[0].message.includes('EISDIR'));
    });

  });

  describe('init', () => {

    it('parseRegistry; malformed registry toml; returns errors[] with parse error detail', () => {
      const r: RegistryResult = parseRegistry('this is [not valid toml');
      assert.deepStrictEqual(r.data, []);
      assert.strictEqual(r.errors.length, 1);
      assert.strictEqual(r.errors[0].rule, 'malformed');
      assert.ok(r.errors[0].message.includes('Invalid character, expected "=" at row 1, col 7'));
    });

  });

  // errors accumulate (collected, not first-error)
  describe('validateFormatValues() (failure-tier gaps)', () => {

    it('multiple invalid fields across [lint] + [attr]; every error collected', () => {
      const config: TrugConfig = {
        lint: {
          case_file: 'YELLING' as any,
          case_header: 'nope' as any,
          indent_kind: 'emoji' as any,
          indent_size: 0,
          mkdn_bullet: 'arrow' as any,
          col_width: -5,
        },
        attr: {
          engine: 'json' as any,
          caml: { space: 'loose' as any },
        },
      };
      const result: CheckResult = validateFormatValues(config);
      assert.strictEqual(result.errors.length, 8);
      const rules: string[] = result.errors.map((e) => e.rule);
      assert.ok(rules.includes('lint-case-file'));
      assert.ok(rules.includes('lint-case-header'));
      assert.ok(rules.includes('lint-indent-kind'));
      assert.ok(rules.includes('lint-indent-size'));
      assert.ok(rules.includes('lint-mkdn-bullet'));
      assert.ok(rules.includes('lint-col-width'));
      assert.ok(rules.includes('attr-engine'));
      assert.ok(rules.includes('attr-caml-space'));
    });

  });

});
