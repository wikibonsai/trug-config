import assert from 'node:assert/strict';

import * as trug from '../../src/index';

interface EditCase {
  config: trug.ConfigObj;
  edit: (config: trug.ConfigObj) => void;
  expected: trug.ConfigObj;
}

interface FieldReading {
  field: string;
  bool: boolean;
  number: number;
  list: string[];
  sub: string;
  subBool: boolean;
}

interface ReadCase {
  config: trug.ConfigObj;
  expected: FieldReading;
}

/** every reader at [s].k and [s.t].k, with the fallbacks true and 7 */
function readAll(config: trug.ConfigObj): FieldReading {
  return {
    field: trug.readField(config, 's', 'k'),
    bool: trug.readFieldBool(config, 's', 'k', true),
    number: trug.readFieldNumber(config, 's', 'k', 7),
    list: trug.readFieldList(config, 's', 'k'),
    sub: trug.readSubField(config, 's', 't', 'k'),
    subBool: trug.readSubFieldBool(config, 's', 't', 'k', true),
  };
}

describe('contract: reading one field', () => {

  const ABSENT: FieldReading = { field: '', bool: true, number: 7, list: [], sub: '', subBool: true };

  const testRead = (params: ReadCase) => (): void => {
    const before: trug.ConfigObj = structuredClone(params.config);
    assert.deepStrictEqual(readAll(params.config), params.expected);
    assert.deepStrictEqual(params.config, before);
  };

  describe('success', () => {

    it('a string', testRead({
      config: { s: { k: 'v' } },
      expected: { ...ABSENT, field: 'v' },
    }));

    it('a boolean', testRead({
      config: { s: { k: false } },
      expected: { ...ABSENT, field: 'false', bool: false },
    }));

    it('a number', testRead({
      config: { s: { k: 4 } },
      expected: { ...ABSENT, field: '4', number: 4 },
    }));

    it('a nested string', testRead({
      config: { s: { t: { k: 'v' } } },
      expected: { ...ABSENT, sub: 'v' },
    }));

    it('a nested boolean', testRead({
      config: { s: { t: { k: false } } },
      expected: { ...ABSENT, sub: 'false', subBool: false },
    }));

    it('a list', () => {
      assert.deepStrictEqual(trug.readFieldList({ s: { k: ['a', 'b'] } }, 's', 'k'), ['a', 'b']);
    });

  });

  describe('edge', () => {

    it('no section', testRead({ config: {}, expected: ABSENT }));

    it('no key', testRead({ config: { s: {} }, expected: ABSENT }));

    it('no nested key', testRead({ config: { s: { t: {} } }, expected: ABSENT }));

    it('zero and empty text are values', testRead({
      config: { s: { k: 0, t: { k: '' } } },
      expected: { ...ABSENT, field: '0', number: 0 },
    }));

    it('text that looks like a boolean is not one', testRead({
      config: { s: { k: 'false', t: { k: 'false' } } },
      expected: { ...ABSENT, field: 'false', sub: 'false' },
    }));

    it('text that looks like a number is not one', testRead({
      config: { s: { k: '4' } },
      expected: { ...ABSENT, field: '4' },
    }));

    it('a list drops what is not text', () => {
      assert.deepStrictEqual(trug.readFieldList({ s: { k: ['a', 3, true] } }, 's', 'k'), ['a']);
    });

  });

});

describe('contract: editing one field', () => {

  const testEdit = (params: EditCase) => (): void => {
    const config: trug.ConfigObj = structuredClone(params.config);
    params.edit(config);
    assert.deepStrictEqual(config, params.expected);
  };

  describe('success', () => {

    it('setField replaces a value and leaves its neighbours', testEdit({
      config: { s: { k: 'old', n: 1 }, z: { k: 'old' } },
      edit: (config: trug.ConfigObj): void => trug.setField(config, 's', 'k', 'new'),
      expected: { s: { k: 'new', n: 1 }, z: { k: 'old' } },
    }));

    it('setField creates the section', testEdit({
      config: {},
      edit: (config: trug.ConfigObj): void => trug.setField(config, 's', 'k', 'new'),
      expected: { s: { k: 'new' } },
    }));

    it('setField removes a key set to empty', testEdit({
      config: { s: { k: 'old', n: 1 } },
      edit: (config: trug.ConfigObj): void => trug.setField(config, 's', 'k', ''),
      expected: { s: { n: 1 } },
    }));

    it('setFieldBool stores a boolean', testEdit({
      config: {},
      edit: (config: trug.ConfigObj): void => trug.setFieldBool(config, 's', 'k', false),
      expected: { s: { k: false } },
    }));

    it('setFieldNumber stores a number', testEdit({
      config: {},
      edit: (config: trug.ConfigObj): void => trug.setFieldNumber(config, 's', 'k', 0),
      expected: { s: { k: 0 } },
    }));

    it('setFieldList stores trimmed entries, without the blank ones', testEdit({
      config: {},
      edit: (config: trug.ConfigObj): void => trug.setFieldList(config, 's', 'k', [' a ', '  ', 'b']),
      expected: { s: { k: ['a', 'b'] } },
    }));

    it('setFieldList removes a key set to an empty list', testEdit({
      config: { s: { k: ['a'], n: 1 } },
      edit: (config: trug.ConfigObj): void => trug.setFieldList(config, 's', 'k', []),
      expected: { s: { n: 1 } },
    }));

    it('setSubField creates the section and sub-table', testEdit({
      config: {},
      edit: (config: trug.ConfigObj): void => trug.setSubField(config, 's', 't', 'k', 'new'),
      expected: { s: { t: { k: 'new' } } },
    }));

    it('setSubField keeps the other keys of the sub-table', testEdit({
      config: { s: { t: { k: 'old', n: 1 } } },
      edit: (config: trug.ConfigObj): void => trug.setSubField(config, 's', 't', 'k', 'new'),
      expected: { s: { t: { k: 'new', n: 1 } } },
    }));

    it('setSubField removes a key set to empty', testEdit({
      config: { s: { t: { k: 'old', n: 1 } } },
      edit: (config: trug.ConfigObj): void => trug.setSubField(config, 's', 't', 'k', ''),
      expected: { s: { t: { n: 1 } } },
    }));

    it('setSubField removes an emptied sub-table and keeps the section', testEdit({
      config: { s: { n: 1, t: { k: 'old' } } },
      edit: (config: trug.ConfigObj): void => trug.setSubField(config, 's', 't', 'k', ''),
      expected: { s: { n: 1 } },
    }));

    it('setSubFieldBool creates the section and sub-table', testEdit({
      config: {},
      edit: (config: trug.ConfigObj): void => trug.setSubFieldBool(config, 's', 't', 'k', false),
      expected: { s: { t: { k: false } } },
    }));

  });

  describe('edge', () => {

    it('setField to empty on an absent key changes nothing', testEdit({
      config: { s: { n: 1 } },
      edit: (config: trug.ConfigObj): void => trug.setField(config, 's', 'k', ''),
      expected: { s: { n: 1 } },
    }));

    it('setSubField to empty on an absent section changes nothing', testEdit({
      config: {},
      edit: (config: trug.ConfigObj): void => trug.setSubField(config, 's', 't', 'k', ''),
      expected: {},
    }));

    it('setSubField to empty on an absent sub-table changes nothing', testEdit({
      config: { s: { n: 1 } },
      edit: (config: trug.ConfigObj): void => trug.setSubField(config, 's', 't', 'k', ''),
      expected: { s: { n: 1 } },
    }));

  });

});
