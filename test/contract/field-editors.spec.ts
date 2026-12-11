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
    field: trug.readField('k', 's', config),
    bool: trug.readFieldBool('k', true, 's', config),
    number: trug.readFieldNumber('k', 7, 's', config),
    list: trug.readFieldList('k', 's', config),
    sub: trug.readField('k', 's.t', config),
    subBool: trug.readFieldBool('k', true, 's.t', config),
  };
}

describe('contract: reading one field', () => {

  const ABSENT: FieldReading = {
    field: '',
    bool: true,
    number: 7,
    list: [],
    sub: '',
    subBool: true,
  };

  const testRead = (params: ReadCase) => (): void => {
    const before: trug.ConfigObj = structuredClone(params.config);
    assert.deepStrictEqual(readAll(params.config), params.expected);
    assert.deepStrictEqual(params.config, before);
  };

  describe('happy path', () => {

    it('a string reads as text, and the typed readers fall back', testRead({
      config: { s: { k: 'v' } },
      expected: { ...ABSENT, field: 'v' },
    }));

    it('a boolean reads as itself and as text', testRead({
      config: { s: { k: false } },
      expected: { ...ABSENT, field: 'false', bool: false },
    }));

    it('a number reads as itself and as text', testRead({
      config: { s: { k: 4 } },
      expected: { ...ABSENT, field: '4', number: 4 },
    }));

    it('a nested string reads as text', testRead({
      config: { s: { t: { k: 'v' } } },
      expected: { ...ABSENT, sub: 'v' },
    }));

    it('a nested boolean reads as itself and as text', testRead({
      config: { s: { t: { k: false } } },
      expected: { ...ABSENT, sub: 'false', subBool: false },
    }));

    it('a list of text reads as itself', () => {
      assert.deepStrictEqual(trug.readFieldList('k', 's', { s: { k: ['a', 'b'] } }), ['a', 'b']);
    });

    it('a nested number reads as itself', () => {
      assert.strictEqual(trug.readFieldNumber('k', 7, 's.t', { s: { t: { k: 4 } } }), 4);
    });

    it('a nested list of text reads as itself', () => {
      assert.deepStrictEqual(
        trug.readFieldList('k', 's.t', { s: { t: { k: ['a', 'b'] } } }),
        ['a', 'b'],
      );
    });

    it('a section two tables deep reads its key', () => {
      assert.strictEqual(trug.readField('k', 's.t.u', { s: { t: { u: { k: 'v' } } } }), 'v');
    });

  });

  describe('edge', () => {

    it('no section reads as the fallbacks', testRead({ config: {}, expected: ABSENT }));

    it('no key reads as the fallbacks', testRead({ config: { s: {} }, expected: ABSENT }));

    it('no nested key reads as the fallbacks', testRead({
      config: { s: { t: {} } },
      expected: ABSENT,
    }));

    it('zero and empty text read as values', testRead({
      config: { s: { k: 0, t: { k: '' } } },
      expected: { ...ABSENT, field: '0', number: 0 },
    }));

    it('text that looks like a boolean does not read as one', testRead({
      config: { s: { k: 'false', t: { k: 'false' } } },
      expected: { ...ABSENT, field: 'false', sub: 'false' },
    }));

    it('text that looks like a number does not read as one', testRead({
      config: { s: { k: '4' } },
      expected: { ...ABSENT, field: '4' },
    }));

    it('a dotted section through text reads as the fallbacks', testRead({
      config: { s: 'text' },
      expected: ABSENT,
    }));

    it('reading a list drops what is not text', () => {
      assert.deepStrictEqual(trug.readFieldList('k', 's', { s: { k: ['a', 3, true] } }), ['a']);
    });

    it('a field left empty in yaml, so null, reads as the fallbacks', testRead({
      config: trug.loadConfigFromString(
        '.yaml',
        's:\n'
      + '  k:\n'
      + '  t:\n'
      + '    k:\n',
      ),
      expected: ABSENT,
    }));

    it('a number that is not finite reads as the number fallback', testRead({
      config: trug.loadConfigFromString(
        '.toml',
        '[s]\n'
      + 'k = nan\n',
      ),
      expected: { ...ABSENT, field: 'NaN' },
    }));

  });

});

describe('contract: editing one field', () => {

  const testEdit = (params: EditCase) => (): void => {
    const config: trug.ConfigObj = structuredClone(params.config);
    params.edit(config);
    assert.deepStrictEqual(config, params.expected);
  };

  describe('happy path', () => {

    it('setField replaces a value and leaves its neighbours', testEdit({
      config: { s: { k: 'old', n: 1 }, z: { k: 'old' } },
      edit: (config: trug.ConfigObj): void => trug.setField('k', 'new', 's', config),
      expected: { s: { k: 'new', n: 1 }, z: { k: 'old' } },
    }));

    it('setField creates the section', testEdit({
      config: {},
      edit: (config: trug.ConfigObj): void => trug.setField('k', 'new', 's', config),
      expected: { s: { k: 'new' } },
    }));

    it('setField removes a key set to empty', testEdit({
      config: { s: { k: 'old', n: 1 } },
      edit: (config: trug.ConfigObj): void => trug.setField('k', '', 's', config),
      expected: { s: { n: 1 } },
    }));

    it('setFieldBool stores a boolean', testEdit({
      config: {},
      edit: (config: trug.ConfigObj): void => trug.setFieldBool('k', false, 's', config),
      expected: { s: { k: false } },
    }));

    it('setFieldNumber stores a number', testEdit({
      config: {},
      edit: (config: trug.ConfigObj): void => trug.setFieldNumber('k', 0, 's', config),
      expected: { s: { k: 0 } },
    }));

    it('setFieldList stores trimmed entries, without the blank ones', testEdit({
      config: {},
      edit: (config: trug.ConfigObj): void => {
        trug.setFieldList('k', [' a ', '  ', 'b'], 's', config);
      },
      expected: { s: { k: ['a', 'b'] } },
    }));

    it('setFieldList removes a key set to an empty list', testEdit({
      config: { s: { k: ['a'], n: 1 } },
      edit: (config: trug.ConfigObj): void => trug.setFieldList('k', [], 's', config),
      expected: { s: { n: 1 } },
    }));

    it('setField on a dotted section creates the section and sub-table', testEdit({
      config: {},
      edit: (config: trug.ConfigObj): void => trug.setField('k', 'new', 's.t', config),
      expected: { s: { t: { k: 'new' } } },
    }));

    it('setField on a dotted section keeps the other keys of the sub-table', testEdit({
      config: { s: { t: { k: 'old', n: 1 } } },
      edit: (config: trug.ConfigObj): void => trug.setField('k', 'new', 's.t', config),
      expected: { s: { t: { k: 'new', n: 1 } } },
    }));

    it('setField on a dotted section removes a key set to empty', testEdit({
      config: { s: { t: { k: 'old', n: 1 } } },
      edit: (config: trug.ConfigObj): void => trug.setField('k', '', 's.t', config),
      expected: { s: { t: { n: 1 } } },
    }));

    it('setField on a dotted section removes an emptied sub-table and keeps the section', testEdit({
      config: { s: { n: 1, t: { k: 'old' } } },
      edit: (config: trug.ConfigObj): void => trug.setField('k', '', 's.t', config),
      expected: { s: { n: 1 } },
    }));

    it('setFieldBool on a dotted section creates the section and sub-table', testEdit({
      config: {},
      edit: (config: trug.ConfigObj): void => trug.setFieldBool('k', false, 's.t', config),
      expected: { s: { t: { k: false } } },
    }));

    it('setFieldNumber on a dotted section stores a number', testEdit({
      config: {},
      edit: (config: trug.ConfigObj): void => trug.setFieldNumber('k', 0, 's.t', config),
      expected: { s: { t: { k: 0 } } },
    }));

    it('setFieldList on a dotted section stores the entries', testEdit({
      config: {},
      edit: (config: trug.ConfigObj): void => trug.setFieldList('k', ['a'], 's.t', config),
      expected: { s: { t: { k: ['a'] } } },
    }));

    it(
      'setFieldList on a dotted section removes an emptied sub-table and keeps the section',
      testEdit({
        config: { s: { n: 1, t: { k: ['a'] } } },
        edit: (config: trug.ConfigObj): void => trug.setFieldList('k', [], 's.t', config),
        expected: { s: { n: 1 } },
      }),
    );

  });

  describe('edge', () => {

    it('setField to empty on an absent key changes nothing', testEdit({
      config: { s: { n: 1 } },
      edit: (config: trug.ConfigObj): void => trug.setField('k', '', 's', config),
      expected: { s: { n: 1 } },
    }));

    it('setField to empty on an absent section changes nothing', testEdit({
      config: {},
      edit: (config: trug.ConfigObj): void => trug.setField('k', '', 's', config),
      expected: {},
    }));

    it('setFieldList to an empty list on an absent section changes nothing', testEdit({
      config: {},
      edit: (config: trug.ConfigObj): void => trug.setFieldList('k', [], 's', config),
      expected: {},
    }));

    it('setField emptying the last key of a section keeps the section', testEdit({
      config: { s: { k: 'old' } },
      edit: (config: trug.ConfigObj): void => trug.setField('k', '', 's', config),
      expected: { s: {} },
    }));

    it('setField emptying the only sub-table keeps the section', testEdit({
      config: { s: { t: { k: 'old' } } },
      edit: (config: trug.ConfigObj): void => trug.setField('k', '', 's.t', config),
      expected: { s: {} },
    }));

    it('setField two tables deep creates every table', testEdit({
      config: {},
      edit: (config: trug.ConfigObj): void => trug.setField('k', 'v', 's.t.u', config),
      expected: { s: { t: { u: { k: 'v' } } } },
    }));

    it('setField emptying a key two tables deep removes each emptied table', testEdit({
      config: { s: { n: 1, t: { u: { k: 'v' } } } },
      edit: (config: trug.ConfigObj): void => trug.setField('k', '', 's.t.u', config),
      expected: { s: { n: 1 } },
    }));

    it('setField emptying a key two tables deep keeps a table with other keys', testEdit({
      config: { s: { t: { m: 1, u: { k: 'v' } } } },
      edit: (config: trug.ConfigObj): void => trug.setField('k', '', 's.t.u', config),
      expected: { s: { t: { m: 1 } } },
    }));

    it('setField to empty on an absent dotted section changes nothing', testEdit({
      config: {},
      edit: (config: trug.ConfigObj): void => trug.setField('k', '', 's.t', config),
      expected: {},
    }));

    it('setField to empty on an absent sub-table changes nothing', testEdit({
      config: { s: { n: 1 } },
      edit: (config: trug.ConfigObj): void => trug.setField('k', '', 's.t', config),
      expected: { s: { n: 1 } },
    }));

    it('setFieldList with only blank entries removes the key', testEdit({
      config: { s: { k: ['a'], n: 1 } },
      edit: (config: trug.ConfigObj): void => trug.setFieldList('k', ['', '  '], 's', config),
      expected: { s: { n: 1 } },
    }));

  });

});
