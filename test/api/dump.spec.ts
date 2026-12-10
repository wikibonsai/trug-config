import assert from 'node:assert/strict';

import {
  dumpConfigToString,
  loadConfigFromString,
} from '../../src/index';


describe('dump', () => {

  describe('dumpConfigToString', () => {

    it('defaults to toml and round-trips via loadConfigFromString', () => {
      // new-format sections round-trip cleanly (they are not migrated)
      const config = { attr: { engine: 'caml' as const }, lint: { indent_size: 2 } };
      const s: string = dumpConfigToString(config);
      assert.deepStrictEqual(loadConfigFromString('.toml', s), config);
    });

    it('dumps yaml when the ext asks for it', () => {
      const s: string = dumpConfigToString({ vault: { name: 'T' } }, 'yaml');
      assert.deepStrictEqual(loadConfigFromString('.yaml', s), { vault: { name: 'T' } });
    });

    it('tolerates a leading dot in ext', () => {
      const s: string = dumpConfigToString({ vault: { name: 'T' } }, '.yaml');
      assert.deepStrictEqual(loadConfigFromString('.yaml', s), { vault: { name: 'T' } });
    });

  });

});
