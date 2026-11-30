/**
 * GENERATED from default/config.toml by generate.ts; do not edit.
 * Regen: `yarn gen:defaults` (drift gate: `yarn verify:defaults`).
 */

import type {
  TrugConfig,
  VaultConfig,
  SemTreeConfig,
  AttrConfig,
  LintConfig,
} from '../lib/types';

/* eslint-disable @stylistic/max-len -- embedded config.toml, aligned comment columns */
/**
 * Raw text of the default config.toml, embedded at build time:
 * the COMMENTED template (option lists + explanations) for planting a fresh user config.
 */
export const DEFAULT_CONFIG_TOML: string = `#
# config
#

[vault]
name        = "wikibonsai"
include     = []
exclude     = [
  '**/.*',
  '**/node_modules',
  '**/.tendr',
  'config.toml',
  't.doc.toml',
  't.attr.toml',
]

[lint]
case_file   = "kebab-case"   # "none" | "Title Case" | "lower case" | "kebab-case" | "snake_case" (for more see https://github.com/wikibonsai/twine-utils#applyCase)
case_header = "kebab-case"   # "none" | "Title Case" | "lower case" | "kebab-case" | "snake_case" (for more see https://github.com/wikibonsai/twine-utils#applyCase)
indent_kind = "space"        # "space" | "tab" (one tab = one level)
indent_size = 2              # spaces per level; does not apply to tabs
mkdn_bullet = "dash"         # "dash" (-) | "asterisk" (*) | "plus" (+) | "none"

[attr]
engine      = "caml"         # "caml" | "yaml"                                           : how attrs are serialized

[attr.caml]
prefix      = true           # true | false                                              : caml colon prefix (":type::" > "type::")
space       = "pretty"       # "pretty" | "pad" | "none"                                 : caml whitespace
list        = "mkdn"         # "mkdn" | "comma"                                          : caml list rendering

[semtree]
root        = "i.root"
# include     = []           # only these index files (empty = all)
# exclude     = []           # index files to exclude e.g. [ 'i.draft', 'i.archive' ]

[semtree.roles]
branch      = "index"        # should match a doctype (see almanac-types)
leaf        = "entry"        # should match a doctype (see almanac-types)

[jot]
target      = "inbox"        # "inbox" | "daily-note"
inbox       = "_jot"         # catch-all landing note for untargeted jots
prefix      = "jot:"         # marker prepended after the bullet (try "#jot" for Tags-view filtering)
bullet      = true           # prefix jots with the [lint].mkdn_bullet char
pad         = true           # pad with a blank line above the jotted line
`;
/* eslint-enable @stylistic/max-len */

/** The full default config, parsed from default/config.toml at BUILD time (no runtime fs). */
export const DEFAULT_CONFIG: TrugConfig = {
  vault: {
    name: 'wikibonsai',
    include: [],
    exclude: [
      '**/.*',
      '**/node_modules',
      '**/.tendr',
      'config.toml',
      't.doc.toml',
      't.attr.toml',
    ],
  },
  lint: {
    case_file: 'kebab-case',
    case_header: 'kebab-case',
    indent_kind: 'space',
    indent_size: 2,
    mkdn_bullet: 'dash',
  },
  attr: {
    engine: 'caml',
    caml: {
      prefix: true,
      space: 'pretty',
      list: 'mkdn',
    },
  },
  semtree: {
    root: 'i.root',
    roles: {
      branch: 'index',
      leaf: 'entry',
    },
  },
  jot: {
    target: 'inbox',
    inbox: '_jot',
    prefix: 'jot:',
    bullet: true,
    pad: true,
  },
};

/** Default `[vault]` section values. */
export const DEFAULT_VAULT: VaultConfig = DEFAULT_CONFIG.vault ?? {};

/** Default `[semtree]` section values. */
export const DEFAULT_SEMTREE: SemTreeConfig = DEFAULT_CONFIG.semtree ?? {};

/** Default `[attr]` section values. */
export const DEFAULT_ATTR: AttrConfig = DEFAULT_CONFIG.attr ?? {};

/** Default `[lint]` section values. */
export const DEFAULT_LINT: LintConfig = DEFAULT_CONFIG.lint ?? {};
