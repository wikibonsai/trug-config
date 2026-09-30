/** Browser-safe public surface: parse/serialize/validate/edit configs, fs-free. */

export {
  loadConfigFromString,
} from './lib/load';

export {
  dumpConfigToString,
} from './lib/dump';

export {
  DEFAULT_CONFIG_PATH,
  DEFAULT_DOCTYPE_PATH,
} from './lib/defaults';

export {
  check,
  validateFormatValues,
} from './lib/validate';

export {
  getAttrEngine,
  getCamlFormat,
  getSemtreeRoot,
  getSemtreeScope,
  getHeaderFormat,
  readField,
  setField,
  readFieldBool,
  setFieldBool,
  readFieldNumber,
  setFieldNumber,
} from './lib/accessors';

export type {
  CamlFormat,
  ConfigObj,
} from './lib/accessors';

// schema enum option lists: the single source (union types derive from these)
export {
  ENGINES,
  CAML_SPACES,
  CAML_LISTS,
  MKDN_BULLETS,
  INDENT_KINDS,
} from './lib/types';

export type {
  CheckResult,
  CheckMessage,
  CheckOpts,
} from './lib/validate';

export type {
  TrugConfig,
  VaultConfig,
  SemTreeConfig,
  AttrConfig,
  AttrEngine,
  ParseOpts,
  CamlSpace,
  CamlList,
  LintConfig,
  Case,
  MkdnBullet,
  IndentKind,
} from './lib/types';

// starter-registry parsing (tendr init / garden-init): fs-free, browser-safe
export { parseRegistry } from './lib/init';
export type { RegistryEntry } from './lib/init';
