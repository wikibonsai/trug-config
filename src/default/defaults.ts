/**
 * GENERATED from default/config.toml by generate.ts; do not edit.
 * Regen: `yarn gen:defaults` (drift gate: `yarn verify:defaults`).
 */

import type {
  TrugConfig,
  VaultConfig,
  KnowtreeConfig,
  AttrConfig,
  LintConfig,
} from '../lib/types';

/**
 * Raw text of the default config.toml, embedded at build time:
 * the COMMENTED template (option lists + explanations) for planting a fresh user config.
 */
export const DEFAULT_CONFIG_TOML: string =
  '#\n'
+ '# config\n'
+ '#\n'
+ '\n'
+ '[vault]\n'
+ 'name        = "wikibonsai"\n'
+ 'include     = []\n'
+ 'exclude     = [\n'
+ "  '**/.*',\n"
+ "  '**/node_modules',\n"
+ ']\n'
+ '\n'
+ '[lint]\n'
+ 'case_file   = "kebab-case"   # "none" | "Title Case" | "lower case" | "kebab-case" | "snake_case" (for more see https://github.com/wikibonsai/twine-utils#applyCase)\n'
+ 'case_header = "kebab-case"   # "none" | "Title Case" | "lower case" | "kebab-case" | "snake_case" (for more see https://github.com/wikibonsai/twine-utils#applyCase)\n'
+ 'indent_kind = "space"        # "space" | "tab" (one tab = one level)\n'
+ 'indent_size = 2              # spaces per level; does not apply to tabs\n'
+ 'mkdn_bullet = "dash"         # "dash" (-) | "asterisk" (*) | "plus" (+) | "none"\n'
+ '\n'
+ '[attr]\n'
+ 'engine      = "caml"         # "caml" | "yaml"                                           : how attrs are serialized\n'
+ '\n'
+ '[attr.caml]\n'
+ 'prefix      = true           # true | false                                              : caml colon prefix (":type::" > "type::")\n'
+ 'space       = "pretty"       # "pretty" | "pad" | "none"                                 : caml whitespace\n'
+ 'list        = "mkdn"         # "mkdn" | "comma"                                          : caml list rendering\n'
+ '\n'
+ '[knowtree]\n'
+ 'root        = "i.root"\n'
+ '# include     = []           # only these index files (empty = all)\n'
+ "# exclude     = []           # index files to exclude e.g. [ 'i.draft', 'i.archive' ]\n"
+ '\n'
+ '[knowtree.roles]\n'
+ 'branch      = "index"        # should match a doctype (see almanac-types)\n'
+ 'leaf        = "entry"        # should match a doctype (see almanac-types)\n'
+ '\n'
+ '[jot]\n'
+ 'target      = "inbox"        # "inbox" | "daily-note"\n'
+ 'inbox       = "_jot"         # catch-all landing note for untargeted jots\n'
+ 'prefix      = "jot:"         # marker prepended after the bullet (try "#jot" for Tags-view filtering)\n'
+ 'bullet      = true           # prefix jots with the [lint].mkdn_bullet char\n'
+ 'pad         = true           # pad with a blank line above the jotted line\n';

/** The full default config, parsed from default/config.toml at BUILD time (no runtime fs). */
export const DEFAULT_CONFIG: TrugConfig = {
  vault: {
    name: 'wikibonsai',
    include: [],
    exclude: [
      '**/.*',
      '**/node_modules',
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
  knowtree: {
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

/** Default `[knowtree]` section values. */
export const DEFAULT_KNOWTREE: KnowtreeConfig = DEFAULT_CONFIG.knowtree ?? {};

/** Default `[attr]` section values. */
export const DEFAULT_ATTR: AttrConfig = DEFAULT_CONFIG.attr ?? {};

/** Default `[lint]` section values. */
export const DEFAULT_LINT: LintConfig = DEFAULT_CONFIG.lint ?? {};
