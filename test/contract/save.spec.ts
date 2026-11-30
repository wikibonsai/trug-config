import assert from 'node:assert/strict';

import * as trug from '../../src/index';

interface PatchCase {
  original: string;
  edit: (config: trug.ConfigObj) => void;
  expected: string;
}

interface PatchErrorCase {
  original: string;
  error: RegExp;
}

interface PatchRefusalCase {
  original: string;
  config: trug.ConfigObj;
  error: RegExp;
}

interface DumpCase {
  config: trug.TrugConfig;
  ext: string | undefined;
  expected: string;
}

interface RoundTripCase {
  ext: string;
  loadExt: string;
}

const FILE: string = '# my config\n'
                   + '\n'
                   + '[vault]\n'
                   + 'name    = "den"   # the name\n'
                   + 'exclude = [\n'
                   + "  'drafts', # wip\n"
                   + ']\n'
                   + '\n'
                   + '[lint]\n'
                   + 'indent_size = 2\n'
                   + '# col_width = 80\n';

describe('contract: an edited config saves back to its file', () => {

  const testPatch = (params: PatchCase) => (): void => {
    const config: trug.TrugConfig = trug.loadConfigFromString(params.original, '.toml');
    params.edit(config);
    const actual: string = trug.patchConfigString(params.original, config);
    assert.strictEqual(actual, params.expected);
    assert.deepStrictEqual(trug.loadConfigFromString(actual, '.toml'), config);
  };

  const testPatchError = (params: PatchErrorCase) => (): void => {
    assert.throws(() => trug.patchConfigString(params.original, {}), params.error);
  };

  const testPatchRefusal = (params: PatchRefusalCase) => (): void => {
    assert.throws(() => trug.patchConfigString(params.original, params.config), params.error);
  };

  describe('success', () => {

    it('no edit changes no byte', testPatch({
      original: FILE,
      edit: () => {},
      expected: FILE,
    }));

    it('the planted template survives a save with no edit', testPatch({
      original: trug.DEFAULT_CONFIG_TOML,
      edit: () => {},
      expected: trug.DEFAULT_CONFIG_TOML,
    }));

    it('a changed value rewrites its line and keeps its comment', testPatch({
      original: FILE,
      edit: (config: trug.ConfigObj): void => trug.setField(config, 'vault', 'name', 'grove'),
      expected: FILE.replace('"den"', '"grove"'),
    }));

    it('a changed number keeps its type', testPatch({
      original: FILE,
      edit: (config: trug.ConfigObj): void => trug.setFieldNumber(config, 'lint', 'indent_size', 4),
      expected: FILE.replace('indent_size = 2', 'indent_size = 4'),
    }));

    it('a changed list is rewritten in place', testPatch({
      original: FILE,
      edit: (config: trug.ConfigObj): void => trug.setFieldList(config, 'vault', 'exclude', ['a', 'b']),
      expected: FILE.replace("[\n  'drafts', # wip\n]", '["a", "b"]'),
    }));

    it('a removed key drops its line', testPatch({
      original: FILE,
      edit: (config: trug.ConfigObj): void => trug.setField(config, 'vault', 'name', ''),
      expected: FILE.replace('name    = "den"   # the name\n', ''),
    }));

    it('a removed list drops every line it spans', testPatch({
      original: FILE,
      edit: (config: trug.ConfigObj): void => trug.setFieldList(config, 'vault', 'exclude', []),
      expected: FILE.replace("exclude = [\n  'drafts', # wip\n]\n", ''),
    }));

    it('a new key joins its section', testPatch({
      original: FILE,
      edit: (config: trug.ConfigObj): void => trug.setField(config, 'vault', 'index', 'db'),
      expected: FILE.replace(']\n\n[lint]', ']\nindex = "db"\n\n[lint]'),
    }));

    it('a new section goes at the end', testPatch({
      original: FILE,
      edit: (config: trug.ConfigObj): void => trug.setFieldBool(config, 'jot', 'pad', false),
      expected: `${FILE}\n[jot]\n  pad = false\n`,
    }));

    it('a new nested section goes at the end', testPatch({
      original: FILE,
      edit: (config: trug.ConfigObj): void => trug.setSubFieldBool(config, 'attr', 'caml', 'prefix', false),
      expected: `${FILE}\n[attr.caml]\n  prefix = false\n`,
    }));

    it('a string changed to a number keeps the new type', testPatch({
      original: '[lint]\nindent_size = "2"\n',
      edit: (config: trug.ConfigObj): void => trug.setFieldNumber(config, 'lint', 'indent_size', 2),
      expected: '[lint]\nindent_size = 2\n',
    }));

    it('a string changed to a boolean keeps the new type', testPatch({
      original: '[jot]\npad = "true"\n',
      edit: (config: trug.ConfigObj): void => trug.setFieldBool(config, 'jot', 'pad', true),
      expected: '[jot]\npad = true\n',
    }));

    it('a changed dotted key rewrites its line', testPatch({
      original: '[attr]\ncaml.prefix = true # p\n',
      edit: (config: trug.ConfigObj): void => trug.setSubFieldBool(config, 'attr', 'caml', 'prefix', false),
      expected: '[attr]\ncaml.prefix = false # p\n',
    }));

    it('a new key in a dotted table joins it as a dotted key', testPatch({
      original: '[attr]\ncaml.prefix = true\n',
      edit: (config: trug.ConfigObj): void => trug.setSubField(config, 'attr', 'caml', 'space', 'pad'),
      expected: '[attr]\ncaml.prefix = true\ncaml.space = "pad"\n',
    }));

    it('a changed key in an inline table rewrites the table', testPatch({
      original: '[attr]\ncaml = { prefix = true } # p\n',
      edit: (config: trug.ConfigObj): void => trug.setSubFieldBool(config, 'attr', 'caml', 'prefix', false),
      expected: '[attr]\ncaml = { prefix = false } # p\n',
    }));

    it('a new key with a space is quoted', testPatch({
      original: '[vault]\nname = "den"\n',
      edit: (config: trug.ConfigObj): void => trug.setField(config, 'vault', 'my key', 'x'),
      expected: '[vault]\nname = "den"\n"my key" = "x"\n',
    }));

    it('a new section with a space is quoted', testPatch({
      original: '[vault]\nname = "den"\n',
      edit: (config: trug.ConfigObj): void => trug.setField(config, 'my sec', 'a', 'x'),
      expected: '[vault]\nname = "den"\n\n["my sec"]\n  a = "x"\n',
    }));

    it('a changed entry in an array of tables rewrites its line', testPatch({
      original: '[[bed]]\nname = "a"\n\n[[bed]]\nname = "b"\n',
      edit: (config: trug.ConfigObj): void => { config.bed[1].name = 'c'; },
      expected: '[[bed]]\nname = "a"\n\n[[bed]]\nname = "c"\n',
    }));

    it('a new entry in an array of tables goes at the end', testPatch({
      original: '[[bed]]\nname = "a"\n',
      edit: (config: trug.ConfigObj): void => { config.bed.push({ name: 'b' }); },
      expected: '[[bed]]\nname = "a"\n\n[[bed]]\n  name = "b"\n',
    }));

    it('a removed entry in an array of tables drops its block', testPatch({
      original: '[[bed]]\nname = "a"\n\n[[bed]]\nname = "b"\n',
      edit: (config: trug.ConfigObj): void => { config.bed.pop(); },
      expected: '[[bed]]\nname = "a"\n\n',
    }));

    it('a removed entry in an array of tables takes its subtables', testPatch({
      original: '[[bed]]\nname = "a"\n[bed.sub]\nk = 1\n\n[[bed]]\nname = "b"\n',
      edit: (config: trug.ConfigObj): void => { config.bed.shift(); },
      expected: '[[bed]]\nname = "b"\n',
    }));

    it('a new key in an array of tables entry joins its block', testPatch({
      original: '[[bed]]\nname = "a"\n\n[[bed]]\nname = "b"\n',
      edit: (config: trug.ConfigObj): void => { config.bed[0].path = 'p'; },
      expected: '[[bed]]\nname = "a"\npath = "p"\n\n[[bed]]\nname = "b"\n',
    }));

  });

  describe('error', () => {

    it('a malformed original throws, naming the row', testPatchError({
      original: '[vault]\nname = \n',
      error: /row 2/,
    }));

    it('text that would not parse is refused', testPatchRefusal({
      original: '[vault]\nexclude = ["a"]\n',
      config: { vault: { exclude: ['a', 1] } },
      error: /config save refused: the patched toml does not parse: .*row 2/,
    }));

    it('a null value is refused, naming the key', testPatchRefusal({
      original: '[vault]\nname = "den"\n',
      config: { vault: { name: null } },
      error: /config save refused: the patched toml changes vault\.name$/,
    }));

  });

  describe('edge', () => {

    it('windows line endings are kept', testPatch({
      original: FILE.replace(/\n/g, '\r\n'),
      edit: (config: trug.ConfigObj): void => trug.setField(config, 'vault', 'index', 'db'),
      expected: FILE.replace(']\n\n[lint]', ']\nindex = "db"\n\n[lint]').replace(/\n/g, '\r\n'),
    }));

    it('a file with no final newline gains none', testPatch({
      original: '[vault]\nname = "den"',
      edit: (config: trug.ConfigObj): void => trug.setField(config, 'vault', 'name', 'grove'),
      expected: '[vault]\nname = "grove"',
    }));

    it('a comment mark inside a value is not a comment', testPatch({
      original: '[jot]\nprefix = "#jot" # tag\n',
      edit: (config: trug.ConfigObj): void => trug.setField(config, 'jot', 'prefix', '#note'),
      expected: '[jot]\nprefix = "#note" # tag\n',
    }));

    it('quotes and backslashes in a new value are escaped', testPatch({
      original: '[jot]\nprefix = "jot:"\n',
      edit: (config: trug.ConfigObj): void => trug.setField(config, 'jot', 'prefix', 'a "b" \\c'),
      expected: '[jot]\nprefix = "a \\"b\\" \\\\c"\n',
    }));

    it('a bracket inside a quoted string in a list is not the list end', testPatch({
      original: '[vault]\nexclude = ["q\\"]", "b"] # wip\n',
      edit: (config: trug.ConfigObj): void => trug.setFieldList(config, 'vault', 'exclude', ['a']),
      expected: '[vault]\nexclude = ["a"] # wip\n',
    }));

    it('a quoted key survives an edit to another key', testPatch({
      original: '[vault]\n"my key" = 1\nname = "den"\n',
      edit: (config: trug.ConfigObj): void => trug.setField(config, 'vault', 'name', 'grove'),
      expected: '[vault]\n"my key" = 1\nname = "grove"\n',
    }));

    it('a quoted section header survives a save with no edit', testPatch({
      original: '["my sec"]\na = 1\n',
      edit: () => {},
      expected: '["my sec"]\na = 1\n',
    }));

    it('a dotted key survives a save with no edit', testPatch({
      original: '[a]\ncaml.space = "pad" # s\n',
      edit: () => {},
      expected: '[a]\ncaml.space = "pad" # s\n',
    }));

    it('an inline table survives a save with no edit', testPatch({
      original: '[attr]\ncaml = { space = "pad" } # s\n',
      edit: () => {},
      expected: '[attr]\ncaml = { space = "pad" } # s\n',
    }));

    it('an array of tables survives a save with no edit', testPatch({
      original: '[[bed]]\nname = "a"\n\n[[bed]]\nname = "b"\n',
      edit: () => {},
      expected: '[[bed]]\nname = "a"\n\n[[bed]]\nname = "b"\n',
    }));

    it('dates survive an edit to another key', testPatch({
      original: '[a]\nd = 2024-01-01\nt = 1979-05-27T07:32:00Z\nn = 1\n',
      edit: (config: trug.ConfigObj): void => trug.setFieldNumber(config, 'a', 'n', 2),
      expected: '[a]\nd = 2024-01-01\nt = 1979-05-27T07:32:00Z\nn = 2\n',
    }));

    it('a multi-line string survives an edit to another key', testPatch({
      original: '[a]\ns = """\nx # y\n[b]\n"""\nn = 1\n',
      edit: (config: trug.ConfigObj): void => trug.setFieldNumber(config, 'a', 'n', 2),
      expected: '[a]\ns = """\nx # y\n[b]\n"""\nn = 2\n',
    }));

    it('an undefined value writes nothing', () => {
      const original: string = '[vault]\nname = "den"\n';
      const actual: string = trug.patchConfigString(original, { vault: { name: 'den', index: undefined } });
      assert.strictEqual(actual, original);
    });

    it('an emptied section keeps its header', () => {
      const actual: string = trug.patchConfigString('[jot]\npad = true\n', {});
      assert.strictEqual(actual, '[jot]\n');
    });

    it('a new empty section writes nothing', () => {
      const original: string = '[vault]\nname = "den"\n';
      const actual: string = trug.patchConfigString(original, { vault: { name: 'den' }, jot: {} });
      assert.strictEqual(actual, original);
    });

    it('yaml is dumped whole', () => {
      const actual: string = trug.patchConfigString(
        'vault:\n  name: den # the name\n',
        { vault: { name: 'grove' } },
        'yaml',
      );
      assert.strictEqual(actual, 'vault:\n  name: grove\n');
    });

    it('an extension may lead with a dot', () => {
      const actual: string = trug.patchConfigString(
        '[vault]\nname = "den" # the name\n',
        { vault: { name: 'grove' } },
        '.toml',
      );
      assert.strictEqual(actual, '[vault]\nname = "grove" # the name\n');
    });

  });

});

describe('contract: a config becomes text', () => {

  const testDump = (params: DumpCase) => (): void => {
    assert.strictEqual(trug.dumpConfigToString(params.config, params.ext), params.expected);
  };

  const testRoundTrip = (params: RoundTripCase) => (): void => {
    const content: string = trug.dumpConfigToString(trug.DEFAULT_CONFIG, params.ext);
    const actual: trug.TrugConfig = trug.loadConfigFromString(content, params.loadExt);
    assert.deepStrictEqual(actual, trug.DEFAULT_CONFIG);
  };

  describe('success', () => {

    it('toml is the default format', testDump({
      config: { vault: { name: 'den' } },
      ext: undefined,
      expected: '[vault]\nname = "den"\n',
    }));

    it('yaml when asked', testDump({
      config: { vault: { name: 'den' } },
      ext: 'yaml',
      expected: 'vault:\n  name: den\n',
    }));

    it('yml when asked', testDump({
      config: { vault: { name: 'den' } },
      ext: 'yml',
      expected: 'vault:\n  name: den\n',
    }));

    it('the default config loads back from toml', testRoundTrip({ ext: 'toml', loadExt: '.toml' }));

    it('the default config loads back from yaml', testRoundTrip({ ext: 'yaml', loadExt: '.yaml' }));

  });

  describe('edge', () => {

    it('an extension may lead with a dot', testDump({
      config: { vault: { name: 'den' } },
      ext: '.yml',
      expected: 'vault:\n  name: den\n',
    }));

  });

});
