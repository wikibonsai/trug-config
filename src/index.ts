/**
 * public surface: parse/serialize/validate/edit configs.
 * fs-free at import; only loadConfig() touches disk, at call time
 */

export {
  loadConfigFromString,
} from './lib/load';

export { loadConfig } from './lib/load-fs';
export type { LoadResult } from './lib/load-fs';

// default VALUES: generated from default/config.toml at build time (no runtime fs)
export {
  DEFAULT_CONFIG_TOML,
  DEFAULT_CONFIG,
  DEFAULT_VAULT,
  DEFAULT_KNOWTREE,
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
  CONFIG_FILE,
  CONFIG_FILES,
  DEFAULT_CONFIG_PATH,
} from './lib/defaults';
export type { ConfigFile } from './lib/defaults';

export {
  check,
  validateFormatValues,
} from './lib/validate';

export {
  getAttrEngine,
  getCamlFormat,
  getKnowtreeRoot,
  getVaultScope,
  getKnowtreeScope,
  getKnowtreeRoles,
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
  KnowtreeConfig,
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

// vault scope: which files enter processing (gitignore-style include/exclude)
export {
  inVault,
  compileVaultScope,
  filterInVault,
  filterChangeSet,
  isConfigFile,
} from './lib/vault-scope';
export type {
  ChangeSet,
  VaultScope,
  VaultGate,
} from './lib/vault-scope';

// starter-registry parsing
export { parseRegistry } from './lib/init';
export type {
  RegistryEntry,
  RegistryResult,
} from './lib/init';
