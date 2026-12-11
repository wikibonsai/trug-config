/**
 * patchConfigString: comment-preserving TOML save. Rewrites ONLY the lines whose value
 * changed (and appends genuinely new keys/sections), leaving comments, blank lines, key
 * order, and unchanged multi-line arrays byte-identical. Pins:
 *  - a changed scalar rewrites its one line; everything else is untouched;
 *  - an unchanged config round-trips byte-identical (idempotent);
 *  - clearing a key (setField '' deletes it) removes just that line;
 *  - nested [section.sub] edits land in the right block;
 *  - a new key appends INSIDE its existing section; a new section appends at EOF;
 *  - changed arrays are replaced; `#` comments (incl `# [TODO]` scratch) always survive
 */
import assert from 'node:assert/strict';

import { loadConfigFromString } from '../../src/lib/load';
import { patchConfigString } from '../../src/lib/patch';

const FIXTURE: string = '#\n'
                      + '# config\n'
                      + '#\n'
                      + '\n'
                      + '[vault]\n'
                      + '  title   = "wikibonsai"\n'
                      + '  exclude = [\n'
                      + "    'config.toml',\n"
                      + "    't.doc.toml',\n"
                      + '  ]\n'
                      + '\n'
                      + '[lint]\n'
                      + '  case_file   = "kebab-case"   # "Title Case" | "kebab-case"\n'
                      + '  indent_size = 2              # integer value\n'
                      + '  # [TODO] strict = true       # warnings become errors\n'
                      + '\n'
                      + '[knowtree]\n'
                      + '  root = "i.root"\n'
                      + '\n'
                      + '[knowtree.roles]\n'
                      + '  branch = "index"\n'
                      + '  leaf   = "entry"\n';

function edit(src: string, mutate: (c: Record<string, any>) => void): string {
  const config: Record<string, any> = loadConfigFromString('.toml', src) as Record<string, any>;
  mutate(config);
  return patchConfigString(src, config, 'toml');
}

describe('patchConfigString (toml, comment-preserving)', () => {

  it('unchanged config → byte-identical (idempotent)', () => {
    assert.equal(edit(FIXTURE, () => { /* no change */ }), FIXTURE);
  });

  it('a changed scalar rewrites only its line, keeping its inline comment + the rest', () => {
    const out: string = edit(FIXTURE, (c) => { c.lint.case_file = 'snake_case'; });
    assert.ok(out.includes('case_file   = "snake_case"   # "Title Case" | "kebab-case"'), out);
    // untouched lines survive verbatim
    assert.ok(out.includes('# [TODO] strict = true       # warnings become errors'));
    assert.ok(out.includes('  indent_size = 2              # integer value'));
    assert.ok(out.includes('  title   = "wikibonsai"'));
  });

  // one-line edits: the mutated line changes, named neighbours survive verbatim
  interface LineEditCase {
    mutate: (c: Record<string, any>) => void;
    has: string[];
    lacks: string[];
  }

  const testLineEdit = (params: LineEditCase) => (): void => {
    const out: string = edit(FIXTURE, params.mutate);
    for (const line of params.has) {
      assert.ok(out.includes(line), `missing: ${line}`);
    }
    for (const line of params.lacks) {
      assert.ok(!out.includes(line), `still present: ${line}`);
    }
  };

  it('a changed number rewrites its line', testLineEdit({
    mutate: (c) => { c.lint.indent_size = 4; },
    has: ['indent_size = 4'],
    lacks: ['indent_size = 2'],
  }));

  it('clearing a key removes just that line, leaving surrounding comments', testLineEdit({
    mutate: (c) => { delete c.lint.case_file; },
    has: ['# [TODO] strict = true', 'indent_size = 2'],
    lacks: ['case_file'],
  }));

  it('nested [section.sub] edit lands in the right block', testLineEdit({
    mutate: (c) => { c.knowtree.roles.branch = 'folder'; },
    has: ['branch = "folder"', 'leaf   = "entry"'],
    lacks: [],
  }));

  it('a new key appends inside its existing section', () => {
    const out: string = edit(FIXTURE, (c) => {
      c.knowtree.root = 'i.root';
      c.knowtree.scope = 'all';
    });
    // appended under [knowtree], BEFORE the [knowtree.roles] header (still a valid [knowtree] key)
    const knowtreeIdx: number = out.indexOf('[knowtree]');
    const rolesIdx: number = out.indexOf('[knowtree.roles]');
    const scopeIdx: number = out.indexOf('scope = "all"');
    assert.ok(scopeIdx > knowtreeIdx && scopeIdx < rolesIdx, out);
  });

  it('a brand-new section appends at EOF with its keys', () => {
    const out: string = edit(FIXTURE, (c) => { c.jot = { inbox: '_jot', bullet: true }; });
    assert.ok(out.includes('[jot]'));
    assert.ok(out.includes('inbox = "_jot"'));
    assert.ok(out.includes('bullet = true'));
    // original content still intact ahead of it
    assert.ok(out.indexOf('[vault]') < out.indexOf('[jot]'));
  });

  it('a changed array is replaced; preceding comments survive', () => {
    const out: string = edit(FIXTURE, (c) => { c.vault.exclude = ['drafts/**', '*.tmp.md']; });
    assert.ok(out.includes('drafts/**'));
    assert.ok(!out.includes("'config.toml'"));
    assert.ok(out.includes('# config'));            // header comment survives
    assert.ok(out.includes('  title   = "wikibonsai"'));
  });

  it('an unchanged multi-line array is left byte-identical', () => {
    const out: string = edit(FIXTURE, (c) => { c.vault.title = 'renamed'; });
    assert.ok(
      out.includes(
        "    'config.toml',\n"
      + "    't.doc.toml',\n"
      + '  ]',
      ),
      out,
    );
  });

  it('re-parsing the patched output yields the mutated config (semantic round-trip)', () => {
    const out: string = edit(FIXTURE, (c) => {
      c.lint.case_file = 'snake_case';
      c.vault.exclude = ['x.md'];
    });
    const reparsed: Record<string, any> = loadConfigFromString('.toml', out) as Record<string, any>;
    assert.equal(reparsed.lint.case_file, 'snake_case');
    assert.deepEqual(reparsed.vault.exclude, ['x.md']);
    assert.equal(reparsed.knowtree.roles.branch, 'index');
  });

  it('NO DATA LOSS: every comment / header / untouched key survives a multi-edit save', () => {
    const out: string = edit(FIXTURE, (c) => {
      c.lint.case_file = 'snake_case';   // scalar change
      c.lint.indent_size = 4;            // number change
      c.vault.exclude = ['drafts/**'];   // array change
      c.knowtree.roles.leaf = 'note';    // nested change
      c.jot = { inbox: '_inbox' };       // brand-new section
    });
    // EVERY comment line from the original is still present
    for (const cm of FIXTURE.split('\n').filter((l) => l.trim().startsWith('#'))) {
      assert.ok(out.includes(cm.trim()), `lost comment: ${cm}`);
    }
    for (const h of ['[vault]', '[lint]', '[knowtree]', '[knowtree.roles]']) {
      assert.ok(out.includes(h), `lost header: ${h}`);
    }
    // untouched keys (incl. the sibling of an edited nested key) survive verbatim
    assert.ok(out.includes('root = "i.root"'));
    assert.ok(out.includes('branch = "index"'));
    assert.ok(out.includes('  title   = "wikibonsai"'));
    // every edit applied, and nothing else changed
    const re: Record<string, any> = loadConfigFromString('.toml', out) as Record<string, any>;
    assert.equal(re.lint.case_file, 'snake_case');
    assert.equal(re.lint.indent_size, 4);
    assert.deepEqual(re.vault.exclude, ['drafts/**']);
    assert.equal(re.knowtree.roles.leaf, 'note');
    assert.equal(re.jot.inbox, '_inbox');
    assert.equal(re.vault.title, 'wikibonsai');      // untouched
    assert.equal(re.knowtree.root, 'i.root');        // untouched
    assert.equal(re.knowtree.roles.branch, 'index'); // untouched
  });

});

// whole output of a one-value edit, by the shape of the value's line
describe('patchConfigString; value shapes', () => {

  interface ShapeCase {
    line: string;
    value: unknown;
    expected: string;
  }

  const testShape = (params: ShapeCase) => (): void => {
    const out: string = edit(`[a]\n${params.line}\n`, (c) => { c.a.x = params.value; });
    assert.strictEqual(out, `[a]\n${params.expected}\n`);
  };

  it('a double-quoted string with escaped quotes', testShape({
    line: 'x = "say \\"hi\\" # no" # note',
    value: 'b',
    expected: 'x = "b" # note',
  }));

  it('a single-quoted string', testShape({
    line: "x = 'a\\b' # note",
    value: 'b',
    expected: 'x = "b" # note',
  }));

  it('an inline array', testShape({
    line: 'x = ["it\'s", "b]"] # note',
    value: ['z'],
    expected: 'x = ["z"] # note',
  }));

  it('a nested inline array', testShape({
    line: 'x = [["a"], ["b"]] # note',
    value: ['z'],
    expected: 'x = ["z"] # note',
  }));

  it('a multi-line array keeps the comment after its closing bracket', testShape({
    line: 'x = [\n'
        + "  'p', # one\n"
        + '] # note',
    value: ['z'],
    expected: 'x = ["z"] # note',
  }));

  it('a bracket in a comment does not close a multi-line array', testShape({
    line: 'x = [ # ]\n'
        + "  'p',\n"
        + '] # note',
    value: ['z'],
    expected: 'x = ["z"] # note',
  }));

  it('a boolean', testShape({
    line: 'x = true # note',
    value: false,
    expected: 'x = false # note',
  }));

  it('a value replaced by another kind', testShape({
    line: 'x = "one" # note',
    value: ['one'],
    expected: 'x = ["one"] # note',
  }));

  it('a nested list', testShape({
    line: 'x = [1] # note',
    value: [[3]],
    expected: 'x = [[3]] # note',
  }));

  it('a date', testShape({
    line: 'x = 2024-01-01 # note',
    value: new Date('2024-01-02T00:00:00Z'),
    expected: 'x = 2024-01-02T00:00:00.000Z # note',
  }));

  it('a table', testShape({
    line: 'x = 1 # note',
    value: { p: 1, 'q r': 'b' },
    expected: 'x = { p = 1, "q r" = "b" } # note',
  }));

  it('a multi-line literal string', testShape({
    line: "x = '''\n"
        + ']\n'
        + '[b]\n'
        + "''' # note",
    value: 'b',
    expected: 'x = "b" # note',
  }));

});
