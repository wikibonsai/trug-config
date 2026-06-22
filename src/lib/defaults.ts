import toml from '@iarna/toml';

import type {
  TrugConfig,
  GardenConfig,
  AuthConfig,
  FormatConfig,
  DocConfig,
  RelConfig,
  AttrConfig,
} from './types';

export const DEFAULT_CONFIG_PATH: string = './config.toml';
export const DEFAULT_DOCTYPE_PATH: string = './t.doc.toml';

// Default config inlined as a string so it works in bundled / browser
// environments where fs.readFileSync is unavailable.  The canonical
// source of truth is src/default/config.toml — keep these in sync.

const DEFAULT_CONFIG_TOML: string =
  '[garden]\n'
+ '  title   = "wikibonsai"\n'
+ '  root    = "i.bonsai"\n'
+ '  index   = "file"\n'
+ '  confirm = true\n'
+ '  save    = "auto"\n'
+ '\n'
+ '[auth]\n'
+ '  mode = "user"\n'
+ '  owner = ""\n'
+ '  agent = ""\n'
+ '  password = false\n'
+ '\n'
+ '[format]\n'
+ '  case_title  = "Title Case"\n'
+ '  case_file   = "kabob-case"\n'
+ '  header      = "html-id"\n'
+ '  mkdn_bullet = "dash"\n'
+ '  indent_kind = "space"\n'
+ '  indent_size = 2\n'
+ '  attrs       = "caml"\n'
+ '  caml_prefix = true\n'
+ '  caml_space  = "pretty"\n'
+ '\n'
+ '[doc]\n'
+ '  [doc.kind]\n'
+ '    [doc.kind.default]\n'
+ '      path   = "/"\n'
+ '      color  = "#3e5c50"\n'
+ '    [doc.kind.template]\n'
+ '      path   = "/template/"\n'
+ '      prefix = "t."\n'
+ '      emoji  = "\uD83E\uDDE9"\n'
+ '      color  = "#F8F0E3"\n'
+ '    [doc.kind.media]\n'
+ '      path   = "/media/"\n'
+ '    [doc.kind.zombie]\n'
+ '      emoji  = "\uD83E\uDDDF"\n'
+ '      color  = "#959DA5"\n'
+ '  [doc.state]\n'
+ '    [doc.state.orphan]\n'
+ '      color  = ""\n'
+ '    [doc.state.isolate]\n'
+ '      color  = ""\n'
+ '\n'
+ '[rel]\n'
+ '  [rel.kind]\n'
+ '    [rel.kind.fam]\n'
+ '      [rel.kind.fam.parent]\n'
+ '        sync  = "hypernym"\n'
+ '      [rel.kind.fam.child]\n'
+ '        sync  = "hyponym"\n'
+ '    [rel.kind.ref]\n'
+ '      sync = ["synonym", "antonym"]\n'
+ '      [rel.kind.ref.attr]\n'
+ '      [rel.kind.ref.link]\n'
+ '      [rel.kind.ref.embed]\n'
+ '\n'
+ '[attr]\n'
+ '  title       = "title"\n'
+ '  def         = "def"\n'
+ '  tag         = "tag"\n'
+ '  open        = "open"\n'
+ '  [attr.id]\n'
+ '    alphabet = ""\n'
+ '    size     = 21\n'
+ '  [attr.update]\n'
+ '    [attr.update.timestamp]\n'
+ '      create    = "ctime"\n'
+ '      modified  = "mtime"\n'
+ '      viewed    = "vtime"\n'
+ '      published = "ptime"\n'
+ '    [attr.update.date]\n'
+ '      create    = "cdate"\n'
+ '      modified  = "mdate"\n'
+ '      viewed    = "vdate"\n'
+ '      published = "pdate"\n'
;

// Parsed from inlined string — no filesystem access required.
const parsed: TrugConfig = toml.parse(DEFAULT_CONFIG_TOML) as unknown as TrugConfig;

export const DEFAULT_CONFIG: TrugConfig = parsed;
export const DEFAULT_GARDEN: GardenConfig = parsed.garden ?? {};
export const DEFAULT_AUTH: AuthConfig = parsed.auth ?? {};
export const DEFAULT_FORMAT: FormatConfig = parsed.format ?? {};
export const DEFAULT_DOC: DocConfig = parsed.doc ?? {};
export const DEFAULT_REL: RelConfig = parsed.rel ?? {};
export const DEFAULT_ATTR: AttrConfig = parsed.attr ?? {};

// backwards compat
/** @deprecated Use `DEFAULT_FORMAT` instead. */
export const DEFAULT_LINT: FormatConfig = DEFAULT_FORMAT;
