import assert from 'node:assert/strict';

import {
  dumpConfigToString,
  loadConfigFromString,
} from '../src/index';


describe('dump', () => {

  describe('dumpConfigToString', () => {

    it('defaults to toml and round-trips via loadConfigFromString', () => {
      const s: string = dumpConfigToString({ format: { attrs: 'caml', indent_size: 2 } });
      assert.deepStrictEqual(
        loadConfigFromString(s, '.toml'),
        { format: { attrs: 'caml', indent_size: 2 } },
      );
    });

    it('dumps yaml when the ext asks for it', () => {
      const s: string = dumpConfigToString({ garden: { title: 'T' } }, 'yaml');
      assert.deepStrictEqual(loadConfigFromString(s, '.yaml'), { garden: { title: 'T' } });
    });

    it('tolerates a leading dot in ext', () => {
      const s: string = dumpConfigToString({ garden: { title: 'T' } }, '.yaml');
      assert.deepStrictEqual(loadConfigFromString(s, '.yaml'), { garden: { title: 'T' } });
    });

  });

});
