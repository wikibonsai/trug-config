import assert from 'node:assert/strict';

import { parseRegistry } from '../../src/index';
import type { RegistryResult } from '../../src/index';


describe('parseRegistry', () => {

  describe('success path', () => {

    it('parses [[bed]] entries into RegistryEntry[]', () => {
      const registry: string = '\n'
                             + '[[bed]]\n'
                             + 'name = "minima"\n'
                             + 'description = "a minimal starter"\n'
                             + '\n'
                             + '[[bed]]\n'
                             + 'name = "notes"\n'
                             + 'description = "note-taking"\n'
                             + 'audience = "writers"\n';
      const result: RegistryResult = parseRegistry(registry);
      assert.deepStrictEqual(result.data, [
        { name: 'minima', description: 'a minimal starter' },
        { name: 'notes', description: 'note-taking', audience: 'writers' },
      ]);
      assert.deepStrictEqual(result.errors, []);
    });

  });

  describe('edge cases', () => {

    it('empty / whitespace-only content yields no entries and no errors', () => {
      assert.deepStrictEqual(parseRegistry(''), { data: [], errors: [] });
      assert.deepStrictEqual(
        parseRegistry(
          '   \n'
        + '  \t',
        ),
        { data: [], errors: [] },
      );
    });

    it('valid toml with no [[bed]] table yields no entries and no errors', () => {
      assert.deepStrictEqual(parseRegistry('title = "no beds here"'), { data: [], errors: [] });
    });

  });

  describe('failure path', () => {

    it('malformed toml returns an error, so a corrupt registry never reads as empty', () => {
      const result: RegistryResult = parseRegistry('this is [not valid toml');
      assert.deepStrictEqual(result.data, []);
      assert.strictEqual(result.errors.length, 1);
      assert.strictEqual(result.errors[0].rule, 'malformed');
      assert.match(result.errors[0].message, /^malformed starter registry toml: Invalid character/);
    });

  });

});
