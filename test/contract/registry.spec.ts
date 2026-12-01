import assert from 'node:assert/strict';

import * as trug from '../../src/index';

interface RegistryCase {
  content: string;
  expected: trug.RegistryResult;
}

describe('contract: registry text becomes starter entries', () => {

  const testRegistry = (params: RegistryCase) => (): void => {
    const actual: trug.RegistryResult = trug.parseRegistry(params.content);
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
      expected: {
        data: [
          { name: 'minima', description: 'a minimal starter' },
          { name: 'notes', description: 'note taking', audience: 'writers' },
        ],
        errors: [],
      },
    }));

  });

  describe('error', () => {

    it('malformed toml has no entries and an error carrying the parser message', testRegistry({
      content: '[[bed]]\nname = \n',
      expected: {
        data: [],
        errors: [{
          rule: 'malformed',
          message: 'malformed starter registry toml: Unexpected character, expecting string, '
                 + 'number, datetime, boolean, inline array or inline table '
                 + 'at row 2, col 8, pos 16:\n'
                 + '1: [[bed]]\n'
                 + '2> name = \n'
                 + '          ^\n'
                 + '3: \n'
                 + '\n',
        }],
      },
    }));

  });

  describe('edge', () => {

    it('empty text has no entries', testRegistry({
      content: '',
      expected: { data: [], errors: [] },
    }));

    it('text with no bed has no entries', testRegistry({
      content: 'title = "x"\n',
      expected: { data: [], errors: [] },
    }));

  });

});
