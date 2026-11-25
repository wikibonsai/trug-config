import assert from 'node:assert/strict';

import * as trug from '../../src/index';

interface RegistryCase {
  content: string;
  expected: trug.RegistryEntry[];
}

describe('contract: registry text becomes starter entries', () => {

  const testRegistry = (params: RegistryCase) => (): void => {
    const actual: trug.RegistryEntry[] = trug.parseRegistry(params.content);
    assert.deepStrictEqual(actual, params.expected);
  };

  describe('success', () => {

    it('entries keep their order and their optional audience', testRegistry({
      content: '[[bed]]\n'
             + 'name = "minima"\n'
             + 'description = "a minimal starter"\n'
             + '\n'
             + '[[bed]]\n'
             + 'name = "notes"\n'
             + 'description = "note taking"\n'
             + 'audience = "writers"\n',
      expected: [
        { name: 'minima', description: 'a minimal starter' },
        { name: 'notes', description: 'note taking', audience: 'writers' },
      ],
    }));

  });

  describe('error', () => {

    it('malformed toml throws, naming the row', () => {
      assert.throws(
        () => trug.parseRegistry('[[bed]]\nname = \n'),
        /^Error: parseRegistry: malformed starter registry toml: .*row 2/s,
      );
    });

  });

  describe('edge', () => {

    it('empty text has no entries', testRegistry({ content: '', expected: [] }));

    it('text with no bed has no entries', testRegistry({ content: 'title = "x"\n', expected: [] }));

  });

});
