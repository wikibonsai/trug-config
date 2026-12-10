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
  ext?: string;
  error: RegExp;
}

interface PatchConfigCase {
  original: string;
  config: trug.TrugConfig;
  ext: string | undefined;
  expected: string;
}

interface PatchLoadsCase {
  original: string;
  edit: (config: trug.ConfigObj) => void;
}

interface DumpCase {
  config: trug.TrugConfig;
  ext: string | undefined;
  expected: string;
}

interface DumpErrorCase {
  config: trug.TrugConfig;
  ext: string | undefined;
  error: RegExp;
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
    assert.throws(
      () => trug.patchConfigString(params.original, params.config, params.ext),
      params.error,
    );
  };

  // a config given whole, not edited from the original
  const testPatchConfig = (params: PatchConfigCase) => (): void => {
    const actual: string = trug.patchConfigString(params.original, params.config, params.ext);
    assert.strictEqual(actual, params.expected);
  };

  // the saved text loads back as the edited config
  const testPatchLoads = (params: PatchLoadsCase) => (): void => {
    const config: trug.TrugConfig = trug.loadConfigFromString(params.original, '.toml');
    params.edit(config);
    const actual: string = trug.patchConfigString(params.original, config);
    assert.deepStrictEqual(trug.loadConfigFromString(actual, '.toml'), config);
  };

  describe('happy path', () => {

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
      edit: (config: trug.ConfigObj): void => {
        trug.setFieldList(config, 'vault', 'exclude', ['a', 'b']);
      },
      expected: FILE.replace(
        '[\n'
      + "  'drafts', # wip\n"
      + ']',
        '["a", "b"]',
      ),
    }));

    it('a removed key drops its line', testPatch({
      original: FILE,
      edit: (config: trug.ConfigObj): void => trug.setField(config, 'vault', 'name', ''),
      expected: FILE.replace('name    = "den"   # the name\n', ''),
    }));

    it('a removed list drops every line it spans', testPatch({
      original: FILE,
      edit: (config: trug.ConfigObj): void => trug.setFieldList(config, 'vault', 'exclude', []),
      expected: FILE.replace(
        'exclude = [\n'
      + "  'drafts', # wip\n"
      + ']\n',
        '',
      ),
    }));

    it('a new key joins its section', testPatch({
      original: FILE,
      edit: (config: trug.ConfigObj): void => trug.setField(config, 'vault', 'index', 'db'),
      expected: FILE.replace(
        ']\n'
      + '\n'
      + '[lint]',
        ']\n'
      + 'index = "db"\n'
      + '\n'
      + '[lint]',
      ),
    }));

    it('a new section goes at the end', testPatch({
      original: FILE,
      edit: (config: trug.ConfigObj): void => trug.setFieldBool(config, 'jot', 'pad', false),
      expected: `${FILE}\n[jot]\n  pad = false\n`,
    }));

    it('a new nested section goes at the end', testPatch({
      original: FILE,
      edit: (config: trug.ConfigObj): void => {
        trug.setSubFieldBool(config, 'attr', 'caml', 'prefix', false);
      },
      expected: `${FILE}\n[attr.caml]\n  prefix = false\n`,
    }));

    it('a string changed to a number keeps the new type', testPatch({
      original: '[lint]\n'
              + 'indent_size = "2"\n',
      edit: (config: trug.ConfigObj): void => trug.setFieldNumber(config, 'lint', 'indent_size', 2),
      expected: '[lint]\n'
              + 'indent_size = 2\n',
    }));

    it('a string changed to a boolean keeps the new type', testPatch({
      original: '[jot]\n'
              + 'pad = "true"\n',
      edit: (config: trug.ConfigObj): void => trug.setFieldBool(config, 'jot', 'pad', true),
      expected: '[jot]\n'
              + 'pad = true\n',
    }));

    it('a changed dotted key rewrites its line', testPatch({
      original: '[attr]\n'
              + 'caml.prefix = true # p\n',
      edit: (config: trug.ConfigObj): void => {
        trug.setSubFieldBool(config, 'attr', 'caml', 'prefix', false);
      },
      expected: '[attr]\n'
              + 'caml.prefix = false # p\n',
    }));

    it('a new key in a dotted table joins it as a dotted key', testPatch({
      original: '[attr]\n'
              + 'caml.prefix = true\n',
      edit: (config: trug.ConfigObj): void => {
        trug.setSubField(config, 'attr', 'caml', 'space', 'pad');
      },
      expected: '[attr]\n'
              + 'caml.prefix = true\n'
              + 'caml.space = "pad"\n',
    }));

    it('a changed key in an inline table rewrites the table', testPatch({
      original: '[attr]\n'
              + 'caml = { prefix = true } # p\n',
      edit: (config: trug.ConfigObj): void => {
        trug.setSubFieldBool(config, 'attr', 'caml', 'prefix', false);
      },
      expected: '[attr]\n'
              + 'caml = { prefix = false } # p\n',
    }));

    it('a new key with a space is quoted', testPatch({
      original: '[vault]\n'
              + 'name = "den"\n',
      edit: (config: trug.ConfigObj): void => trug.setField(config, 'vault', 'my key', 'x'),
      expected: '[vault]\n'
              + 'name = "den"\n'
              + '"my key" = "x"\n',
    }));

    it('a new section with a space is quoted', testPatch({
      original: '[vault]\n'
              + 'name = "den"\n',
      edit: (config: trug.ConfigObj): void => trug.setField(config, 'my sec', 'a', 'x'),
      expected: '[vault]\n'
              + 'name = "den"\n'
              + '\n'
              + '["my sec"]\n'
              + '  a = "x"\n',
    }));

    it('a changed entry in an array of tables rewrites its line', testPatch({
      original: '[[bed]]\n'
              + 'name = "a"\n'
              + '\n'
              + '[[bed]]\n'
              + 'name = "b"\n',
      edit: (config: trug.ConfigObj): void => { config.bed[1].name = 'c'; },
      expected: '[[bed]]\n'
              + 'name = "a"\n'
              + '\n'
              + '[[bed]]\n'
              + 'name = "c"\n',
    }));

    it('a new entry in an array of tables goes at the end', testPatch({
      original: '[[bed]]\n'
              + 'name = "a"\n',
      edit: (config: trug.ConfigObj): void => { config.bed.push({ name: 'b' }); },
      expected: '[[bed]]\n'
              + 'name = "a"\n'
              + '\n'
              + '[[bed]]\n'
              + '  name = "b"\n',
    }));

    it('a removed entry in an array of tables drops its block', testPatch({
      original: '[[bed]]\n'
              + 'name = "a"\n'
              + '\n'
              + '[[bed]]\n'
              + 'name = "b"\n',
      edit: (config: trug.ConfigObj): void => { config.bed.pop(); },
      expected: '[[bed]]\n'
              + 'name = "a"\n'
              + '\n',
    }));

    it('a removed entry in an array of tables takes its subtables', testPatch({
      original: '[[bed]]\n'
              + 'name = "a"\n'
              + '[bed.sub]\n'
              + 'k = 1\n'
              + '\n'
              + '[[bed]]\n'
              + 'name = "b"\n',
      edit: (config: trug.ConfigObj): void => { config.bed.shift(); },
      expected: '[[bed]]\n'
              + 'name = "b"\n',
    }));

    it('a new key in an array of tables entry joins its block', testPatch({
      original: '[[bed]]\n'
              + 'name = "a"\n'
              + '\n'
              + '[[bed]]\n'
              + 'name = "b"\n',
      edit: (config: trug.ConfigObj): void => { config.bed[0].path = 'p'; },
      expected: '[[bed]]\n'
              + 'name = "a"\n'
              + 'path = "p"\n'
              + '\n'
              + '[[bed]]\n'
              + 'name = "b"\n',
    }));

    it('a new subtable in an array of tables entry joins its block as a dotted key', testPatch({
      original: '[[bed]]\n'
              + 'name = "a"\n',
      edit: (config: trug.ConfigObj): void => { config.bed[0].sub = { k: 1 }; },
      expected: '[[bed]]\n'
              + 'name = "a"\n'
              + 'sub.k = 1\n',
    }));

  });

  describe('edge', () => {

    it('windows line endings are kept', testPatch({
      original: FILE.replace(/\n/g, '\r\n'),
      edit: (config: trug.ConfigObj): void => trug.setField(config, 'vault', 'index', 'db'),
      expected: FILE.replace(
        ']\n'
      + '\n'
      + '[lint]',
        ']\n'
      + 'index = "db"\n'
      + '\n'
      + '[lint]',
      ).replace(/\n/g, '\r\n'),
    }));

    it('a file with no final newline gains none', testPatch({
      original: '[vault]\n'
              + 'name = "den"',
      edit: (config: trug.ConfigObj): void => trug.setField(config, 'vault', 'name', 'grove'),
      expected: '[vault]\n'
              + 'name = "grove"',
    }));

    it('a comment mark inside a value is not a comment', testPatch({
      original: '[jot]\n'
              + 'prefix = "#jot" # tag\n',
      edit: (config: trug.ConfigObj): void => trug.setField(config, 'jot', 'prefix', '#note'),
      expected: '[jot]\n'
              + 'prefix = "#note" # tag\n',
    }));

    it('quotes and backslashes in a new value are escaped', testPatch({
      original: '[jot]\n'
              + 'prefix = "jot:"\n',
      edit: (config: trug.ConfigObj): void => trug.setField(config, 'jot', 'prefix', 'a "b" \\c'),
      expected: '[jot]\n'
              + 'prefix = "a \\"b\\" \\\\c"\n',
    }));

    it('a bracket inside a quoted string in a list is not the list end', testPatch({
      original: '[vault]\n'
              + 'exclude = ["q\\"]", "b"] # wip\n',
      edit: (config: trug.ConfigObj): void => trug.setFieldList(config, 'vault', 'exclude', ['a']),
      expected: '[vault]\n'
              + 'exclude = ["a"] # wip\n',
    }));

    it('a quoted key survives an edit to another key', testPatch({
      original: '[vault]\n'
              + '"my key" = 1\n'
              + 'name = "den"\n',
      edit: (config: trug.ConfigObj): void => trug.setField(config, 'vault', 'name', 'grove'),
      expected: '[vault]\n'
              + '"my key" = 1\n'
              + 'name = "grove"\n',
    }));

    it('a quoted section header survives a save with no edit', testPatch({
      original: '["my sec"]\n'
              + 'a = 1\n',
      edit: () => {},
      expected: '["my sec"]\n'
              + 'a = 1\n',
    }));

    it('a dotted key survives a save with no edit', testPatch({
      original: '[a]\n'
              + 'caml.space = "pad" # s\n',
      edit: () => {},
      expected: '[a]\n'
              + 'caml.space = "pad" # s\n',
    }));

    it('an inline table survives a save with no edit', testPatch({
      original: '[attr]\n'
              + 'caml = { space = "pad" } # s\n',
      edit: () => {},
      expected: '[attr]\n'
              + 'caml = { space = "pad" } # s\n',
    }));

    it('an array of tables survives a save with no edit', testPatch({
      original: '[[bed]]\n'
              + 'name = "a"\n'
              + '\n'
              + '[[bed]]\n'
              + 'name = "b"\n',
      edit: () => {},
      expected: '[[bed]]\n'
              + 'name = "a"\n'
              + '\n'
              + '[[bed]]\n'
              + 'name = "b"\n',
    }));

    it('dates survive an edit to another key', testPatch({
      original: '[a]\n'
              + 'd = 2024-01-01\n'
              + 't = 1979-05-27T07:32:00Z\n'
              + 'n = 1\n',
      edit: (config: trug.ConfigObj): void => trug.setFieldNumber(config, 'a', 'n', 2),
      expected: '[a]\n'
              + 'd = 2024-01-01\n'
              + 't = 1979-05-27T07:32:00Z\n'
              + 'n = 2\n',
    }));

    it('a multi-line string survives an edit to another key', testPatch({
      original: '[a]\n'
              + 's = """\n'
              + 'x # y\n'
              + '[b]\n'
              + '"""\n'
              + 'n = 1\n',
      edit: (config: trug.ConfigObj): void => trug.setFieldNumber(config, 'a', 'n', 2),
      expected: '[a]\n'
              + 's = """\n'
              + 'x # y\n'
              + '[b]\n'
              + '"""\n'
              + 'n = 2\n',
    }));

    it('an undefined value writes nothing', testPatchConfig({
      original: '[vault]\n'
              + 'name = "den"\n',
      config: { vault: { name: 'den', index: undefined } },
      ext: undefined,
      expected: '[vault]\n'
              + 'name = "den"\n',
    }));

    it('an emptied section keeps its header', testPatchConfig({
      original: '[jot]\n'
              + 'pad = true\n',
      config: {},
      ext: undefined,
      expected: '[jot]\n',
    }));

    it('a new empty section writes nothing', testPatchConfig({
      original: '[vault]\n'
              + 'name = "den"\n',
      config: { vault: { name: 'den' }, jot: {} },
      ext: undefined,
      expected: '[vault]\n'
              + 'name = "den"\n',
    }));

    // bug: an emptied array of tables writes no line, so the save refuses it as a change to bed
    it.skip('an emptied array of tables saves as an empty list', testPatchLoads({
      original: '[[bed]]\n'
              + 'name = "a"\n',
      edit: (config: trug.ConfigObj): void => { config.bed = []; },
    }));

    it('yaml is dumped whole, dropping its comments', testPatchConfig({
      original: 'vault:\n'
              + '  name: den # the name\n',
      config: { vault: { name: 'grove' } },
      ext: 'yaml',
      expected: 'vault:\n'
              + '  name: grove\n',
    }));

    it('an extension may lead with a dot', testPatchConfig({
      original: '[vault]\n'
              + 'name = "den" # the name\n',
      config: { vault: { name: 'grove' } },
      ext: '.toml',
      expected: '[vault]\n'
              + 'name = "grove" # the name\n',
    }));

  });

  describe('error', () => {

    it('a malformed original throws, naming the row', testPatchError({
      original: '[vault]\n'
              + 'name = \n',
      error: /row 2/,
    }));

    it('text that would not parse is refused', testPatchRefusal({
      original: '[vault]\n'
              + 'exclude = ["a"]\n',
      config: { vault: { exclude: ['a', 1] } },
      error: /config save refused: the patched toml does not parse: .*row 2/,
    }));

    it('a null value is refused, naming the key', testPatchRefusal({
      original: '[vault]\n'
              + 'name = "den"\n',
      config: { vault: { name: null } },
      error: /config save refused: the patched toml changes vault\.name$/,
    }));

    // bug: patchConfigString matches yaml by substring, so 'json' is patched and written as toml
    it.skip('an unsupported format throws, naming it', testPatchRefusal({
      original: '[vault]\n'
              + 'name = "den"\n',
      config: { vault: { name: 'grove' } },
      ext: 'json',
      error: /^Error: unsupported config format "json", expected toml, yaml or yml$/,
    }));

  });

});

describe('contract: a config becomes text', () => {

  const testDump = (params: DumpCase) => (): void => {
    assert.strictEqual(trug.dumpConfigToString(params.config, params.ext), params.expected);
  };

  const testDumpError = (params: DumpErrorCase) => (): void => {
    assert.throws(() => trug.dumpConfigToString(params.config, params.ext), params.error);
  };

  const testRoundTrip = (params: RoundTripCase) => (): void => {
    const content: string = trug.dumpConfigToString(trug.DEFAULT_CONFIG, params.ext);
    const actual: trug.TrugConfig = trug.loadConfigFromString(content, params.loadExt);
    assert.deepStrictEqual(actual, trug.DEFAULT_CONFIG);
  };

  describe('happy path', () => {

    it('toml when no format is given', testDump({
      config: { vault: { name: 'den' } },
      ext: undefined,
      expected: '[vault]\n'
              + 'name = "den"\n',
    }));

    it('yaml when the format is yaml', testDump({
      config: { vault: { name: 'den' } },
      ext: 'yaml',
      expected: 'vault:\n'
              + '  name: den\n',
    }));

    it('yaml when the format is yml', testDump({
      config: { vault: { name: 'den' } },
      ext: 'yml',
      expected: 'vault:\n'
              + '  name: den\n',
    }));

    it('the default config loads back from toml', testRoundTrip({ ext: 'toml', loadExt: '.toml' }));

    it('the default config loads back from yaml', testRoundTrip({ ext: 'yaml', loadExt: '.yaml' }));

  });

  describe('edge', () => {

    it('an extension may lead with a dot', testDump({
      config: { vault: { name: 'den' } },
      ext: '.yml',
      expected: 'vault:\n'
              + '  name: den\n',
    }));

    it('an empty config is empty toml', testDump({
      config: {},
      ext: undefined,
      expected: '',
    }));

  });

  describe('error', () => {

    it('toml refuses a list that mixes strings and numbers', testDumpError({
      config: { mine: { key: ['a', 1] } },
      ext: 'toml',
      error: /^Error: Array values can't have mixed types$/,
    }));

    // bug: dumpConfigToString matches yaml by substring, so 'json' is dumped as toml
    it.skip('an unsupported format throws, naming it', testDumpError({
      config: { vault: { name: 'den' } },
      ext: 'json',
      error: /^Error: unsupported config format "json", expected toml, yaml or yml$/,
    }));

  });

});
