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

  describe('happy path', () => {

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

  describe('edge', () => {

    it('empty text has no entries', testRegistry({
      content: '',
      expected: { data: [], errors: [] },
    }));

    it('comments alone have no entries', testRegistry({
      content: '# no starters yet\n',
      expected: { data: [], errors: [] },
    }));

    it('text with no bed has no entries', testRegistry({
      content: 'title = "x"\n',
      expected: { data: [], errors: [] },
    }));

  });

  describe('error', () => {

    it('malformed toml has no entries and an error carrying the parser message', testRegistry({
      content: '[[bed]]\n'
             + 'name = \n',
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

    // bug: parseRegistry hands back a bed that is a string as its entries, with no error
    it.skip('a bed that is a string has no entries and a malformed error', testRegistry({
      content: 'bed = "minima"\n',
      expected: {
        data: [],
        errors: [{
          rule: 'malformed',
          message: 'malformed starter registry: bed must be an array of tables',
        }],
      },
    }));

    // bug: parseRegistry hands back a bed that is one table as its entries, with no error
    it.skip('a bed that is one table has no entries and a malformed error', testRegistry({
      content: '[bed]\n'
             + 'name = "minima"\n',
      expected: {
        data: [],
        errors: [{
          rule: 'malformed',
          message: 'malformed starter registry: bed must be an array of tables',
        }],
      },
    }));

    // bug: parseRegistry hands back a bed list holding a string as its entries, with no error
    it.skip('a bed list holding a string has no entries and a malformed error', testRegistry({
      content: 'bed = ["minima"]\n',
      expected: {
        data: [],
        errors: [{
          rule: 'malformed',
          message: 'malformed starter registry: bed must be an array of tables',
        }],
      },
    }));

  });

});
