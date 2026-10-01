/** GENERATED from default/config.toml by generate.ts; do not edit. Regen: `yarn gen:defaults` (drift gate: `yarn verify:defaults`). */

import type {
  TrugConfig,
  VaultConfig,
  SemTreeConfig,
  AttrConfig,
  LintConfig,
} from '../lib/types';

/** Raw text of the default config.toml, embedded at build time: the COMMENTED template (option lists + explanations) for planting a fresh user config. */
export const DEFAULT_CONFIG_TOML: string = `#
# config
#

[vault]
  title   = "wikibonsai"
  include = []
  exclude = [
    'config.toml',
    't.doc.toml',
    't.attr.toml',
  ]

[attr]
  engine      = "caml"         # "caml" | "yaml"                                           : how attrs are serialized
  caml_prefix = true           # true | false                                              : caml colon prefix (":type::" > "type::")
  caml_space  = "pretty"       # "pretty" | "pad" | "none"                                 : caml whitespace
  caml_list   = "mkdn"         # "mkdn" | "comma"                                          : caml list rendering

[semtree]
  root    = "i.root"
  # include = []               # only these index files (empty = all)
  # exclude = []               # e.g. [ 'i.draft', 'i.archive' ]

[lint]
  case_file   = "kebab-case"   # "Title Case" | "lower case" | "kebab-case" | "snake_case"
  case_header = "kebab-case"   # "Title Case" | "lower case" | "kebab-case" | "snake_case"
  indent_kind = "space"        # "space" | "tab"
  indent_size = 2              # integer value
  mkdn_bullet = "dash"         # "dash" (-) | "asterisk" (*) | "plus" (+) | "none"
  # [TODO] col_width = 80             # max line length
  # [TODO] strict    = true           # warnings become errors
  # [TODO] spell     = true           # print spelling warnings
  # [TODO] grammar   = true           # print grammar warnings
`;

/** The full default config, parsed from default/config.toml at BUILD time (no runtime fs). */
export const DEFAULT_CONFIG: TrugConfig = {
  vault: {
    title: 'wikibonsai',
    include: [],
    exclude: [
      'config.toml',
      't.doc.toml',
      't.attr.toml',
    ],
  },
  attr: {
    engine: 'caml',
    caml_prefix: true,
    caml_space: 'pretty',
    caml_list: 'mkdn',
  },
  semtree: {
    root: 'i.root',
  },
  lint: {
    case_file: 'kebab-case',
    case_header: 'kebab-case',
    indent_kind: 'space',
    indent_size: 2,
    mkdn_bullet: 'dash',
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
