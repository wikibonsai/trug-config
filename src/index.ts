/** Public surface: parse/serialize/validate/edit configs. Fs-free at import; only loadConfig() touches disk, at call time. */

export {
  loadConfigFromString,
} from './lib/load';

// fs at CALL time only (deferred require): reads the user's config file
export { loadConfig } from './lib/load-fs';
export type { LoadResult } from './lib/load-fs';

// default VALUES: generated from default/config.toml at build time (no runtime fs)
export {
  DEFAULT_CONFIG_TOML,
  DEFAULT_CONFIG,
  DEFAULT_VAULT,
  DEFAULT_SEMTREE,
  DEFAULT_ATTR,
  DEFAULT_LINT,
} from './default/defaults';

export {
  dumpConfigToString,
} from './lib/dump';

export {
  patchConfigString,
} from './lib/patch';

export {
  CONFIG_FILES,
  DEFAULT_CONFIG_PATH,
  DEFAULT_DOCTYPE_PATH,
} from './lib/defaults';
export type { ConfigFile } from './lib/defaults';

export {
  check,
  validateFormatValues,
} from './lib/validate';

export {
  getAttrEngine,
  getCamlFormat,
  getSemtreeRoot,
  getVaultScope,
  getSemtreeScope,
  getSemtreeRoles,
  getBulletChar,
  getJotFormat,
  getHeaderFormat,
  readField,
  setField,
  readSubField,
  setSubField,
  readFieldBool,
  setFieldBool,
  readSubFieldBool,
  setSubFieldBool,
  readFieldNumber,
  setFieldNumber,
  readFieldList,
  setFieldList,
} from './lib/accessors';

export type {
  CamlFormat,
  JotFormat,
  ConfigObj,
} from './lib/accessors';

// schema enum option lists: the single source (union types derive from these)
export {
  ENGINES,
  CAML_SPACES,
  CAML_LISTS,
  MKDN_BULLETS,
  INDENT_KINDS,
  JOT_TARGETS,
  INDEX_MODES,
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
  CamlConfig,
  ParseOpts,
  CamlSpace,
  CamlList,
  LintConfig,
  MkdnBullet,
  IndentKind,
  JotConfig,
  JotTarget,
  IndexMode,
} from './lib/types';

// vault scope: which files enter processing (Jekyll-style include/exclude)
export { inVault, filterInVault, filterChangeSet, isConfigFile } from './lib/vault-scope';
export type { ChangeSet, VaultScope } from './lib/vault-scope';

// starter-registry parsing (tendr init / garden-init): fs-free, browser-safe
export { parseRegistry } from './lib/init';
export type { RegistryEntry } from './lib/init';
