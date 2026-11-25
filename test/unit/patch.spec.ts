/**
 * patchConfigString: comment-preserving TOML save. Rewrites ONLY the lines whose value
 * changed (and appends genuinely new keys/sections), leaving comments, blank lines, key
 * order, and unchanged multi-line arrays byte-identical. Pins:
 *  - a changed scalar rewrites its one line; everything else is untouched;
 *  - an unchanged config round-trips byte-identical (idempotent);
 *  - clearing a key (setField '' deletes it) removes just that line;
 *  - nested [section.sub] edits land in the right block;
 *  - a new key appends INSIDE its existing section; a new section appends at EOF;
 *  - changed arrays are replaced; `#` comments (incl `# [TODO]` scratch) always survive.
 */
import assert from 'node:assert/strict';

import { loadConfigFromString } from '../../src/lib/load';
import { patchConfigString } from '../../src/lib/patch';

const FIXTURE = `#
# config
#

[vault]
  title   = "wikibonsai"
  exclude = [
    'config.toml',
    't.doc.toml',
  ]

[lint]
  case_file   = "kebab-case"   # "Title Case" | "kebab-case"
  indent_size = 2              # integer value
  # [TODO] strict = true       # warnings become errors

[semtree]
  root = "i.root"

[semtree.roles]
  branch = "index"
  leaf   = "entry"
`;

function edit(src: string, mutate: (c: Record<string, any>) => void): string {
  const config: Record<string, any> = loadConfigFromString(src, '.toml') as Record<string, any>;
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
    descr: string;
    mutate: (c: Record<string, any>) => void;
    has: string[];
    lacks: string[];
  }

  const lineEditCases: LineEditCase[] = [
    {
      descr: 'a changed number rewrites its line',
      mutate: (c) => { c.lint.indent_size = 4; },
      has: ['indent_size = 4'],
      lacks: ['indent_size = 2'],
    },
    {
      descr: 'clearing a key removes just that line, leaving surrounding comments',
      mutate: (c) => { delete c.lint.case_file; },
      has: ['# [TODO] strict = true', 'indent_size = 2'],
      lacks: ['case_file'],
    },
    {
      descr: 'nested [section.sub] edit lands in the right block',
      mutate: (c) => { c.semtree.roles.branch = 'folder'; },
      has: ['branch = "folder"', 'leaf   = "entry"'],
      lacks: [],
    },
  ];

  for (const cse of lineEditCases) {
    it(cse.descr, () => {
      const out: string = edit(FIXTURE, cse.mutate);
      for (const line of cse.has) {
        assert.ok(out.includes(line), `missing: ${line}`);
      }
      for (const line of cse.lacks) {
        assert.ok(!out.includes(line), `still present: ${line}`);
      }
    });
  }

  it('a new key appends inside its existing section', () => {
    const out: string = edit(FIXTURE, (c) => {
      c.semtree.root = 'i.root';
      c.semtree.scope = 'all';
    });
    // appended under [semtree], BEFORE the [semtree.roles] header (still a valid [semtree] key)
    const semtreeIdx: number = out.indexOf('[semtree]');
    const rolesIdx: number = out.indexOf('[semtree.roles]');
    const scopeIdx: number = out.indexOf('scope = "all"');
    assert.ok(scopeIdx > semtreeIdx && scopeIdx < rolesIdx, out);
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
    assert.ok(out.includes("    'config.toml',\n    't.doc.toml',\n  ]"), out);
  });

  it('re-parsing the patched output yields the mutated config (semantic round-trip)', () => {
    const out: string = edit(FIXTURE, (c) => {
      c.lint.case_file = 'snake_case';
      c.vault.exclude = ['x.md'];
    });
    const reparsed: Record<string, any> = loadConfigFromString(out, '.toml') as Record<string, any>;
    assert.equal(reparsed.lint.case_file, 'snake_case');
    assert.deepEqual(reparsed.vault.exclude, ['x.md']);
    assert.equal(reparsed.semtree.roles.branch, 'index');
  });

  it('NO DATA LOSS: every comment / header / untouched key survives a multi-edit save', () => {
    const out: string = edit(FIXTURE, (c) => {
      c.lint.case_file = 'snake_case';   // scalar change
      c.lint.indent_size = 4;            // number change
      c.vault.exclude = ['drafts/**'];   // array change
      c.semtree.roles.leaf = 'note';     // nested change
      c.jot = { inbox: '_inbox' };       // brand-new section
    });
    // EVERY comment line from the original is still present
    for (const cm of FIXTURE.split('\n').filter((l) => l.trim().startsWith('#'))) {
      assert.ok(out.includes(cm.trim()), `lost comment: ${cm}`);
    }
    for (const h of ['[vault]', '[lint]', '[semtree]', '[semtree.roles]']) {
      assert.ok(out.includes(h), `lost header: ${h}`);
    }
    // untouched keys (incl. the sibling of an edited nested key) survive verbatim
    assert.ok(out.includes('root = "i.root"'));
    assert.ok(out.includes('branch = "index"'));
    assert.ok(out.includes('  title   = "wikibonsai"'));
    // every edit applied, and nothing else changed
    const re: Record<string, any> = loadConfigFromString(out, '.toml') as Record<string, any>;
    assert.equal(re.lint.case_file, 'snake_case');
    assert.equal(re.lint.indent_size, 4);
    assert.deepEqual(re.vault.exclude, ['drafts/**']);
    assert.equal(re.semtree.roles.leaf, 'note');
    assert.equal(re.jot.inbox, '_inbox');
    assert.equal(re.vault.title, 'wikibonsai');     // untouched
    assert.equal(re.semtree.root, 'i.root');        // untouched
    assert.equal(re.semtree.roles.branch, 'index'); // untouched
  });

});
