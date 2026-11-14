import assert from 'node:assert/strict';

import { parseRegistry } from '../../src/index';
import type { RegistryEntry } from '../../src/index';


describe('parseRegistry', () => {

  describe('success path', () => {

    it('parses [[bed]] entries into RegistryEntry[]', () => {
      const registry: string = `
[[bed]]
name = "minima"
description = "a minimal starter"

[[bed]]
name = "notes"
description = "note-taking"
audience = "writers"
`;
      const entries: RegistryEntry[] = parseRegistry(registry);
      assert.deepStrictEqual(entries, [
        { name: 'minima', description: 'a minimal starter' },
        { name: 'notes', description: 'note-taking', audience: 'writers' },
      ]);
    });

  });

  describe('edge cases', () => {

    it('empty / whitespace-only content yields []', () => {
      assert.deepStrictEqual(parseRegistry(''), []);
      assert.deepStrictEqual(parseRegistry('   \n  \t'), []);
    });

    it('valid toml with no [[bed]] table yields []', () => {
      assert.deepStrictEqual(parseRegistry('title = "no beds here"'), []);
    });

  });

  describe('failure path', () => {

    it('throws with context on malformed toml (does NOT mask a corrupt registry as empty)', () => {
      assert.throws(
        () => parseRegistry('this is [not valid toml'),
        /parseRegistry: malformed starter registry/,
      );
    });

  });

});
