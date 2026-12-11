import assert from 'node:assert/strict';
import fs from 'fs';
import sinon from 'sinon';

import { loadConfig } from '../../src/lib/load-fs';
import type { LoadResult } from '../../src/lib/load-fs';

interface ReadErrorCase {
  thrown: unknown;
  expected: LoadResult;
}

describe('loadConfig', () => {

  let read: sinon.SinonStub;

  beforeEach(() => {
    read = sinon.stub(fs, 'readFileSync');
  });

  afterEach(() => {
    read.restore();
  });

  const testReadError = (params: ReadErrorCase) => (): void => {
    read.callsFake(() => { throw params.thrown; });
    const actual: LoadResult = loadConfig('/vault/config.toml');
    assert.deepStrictEqual(actual, params.expected);
  };

  it('no uri reads the default path', () => {
    read.returns(
      '[vault]\n'
    + 'name = "den"\n',
    );
    assert.strictEqual(loadConfig().data.vault?.name, 'den');
    assert.deepStrictEqual(read.args, [['./config.toml', 'utf8']]);
  });

  it('a missing file is an empty config', testReadError({
    thrown: Object.assign(new Error('gone'), { code: 'ENOENT' }),
    expected: { data: {}, errors: [] },
  }));

  it('a permission error keeps its message', testReadError({
    thrown: Object.assign(new Error('EACCES: permission denied'), { code: 'EACCES' }),
    expected: {
      data: {},
      errors: [{
        rule: 'unreadable',
        message: 'failed to read /vault/config.toml: EACCES: permission denied',
      }],
    },
  }));

  it('a thrown value that is not an Error keeps its text', testReadError({
    thrown: 'disk asleep',
    expected: {
      data: {},
      errors: [{ rule: 'unreadable', message: 'failed to read /vault/config.toml: disk asleep' }],
    },
  }));

});
