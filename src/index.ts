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
  CamlSpace,
  CamlList,
  LintConfig,
  CaseValue,
  MkdnBullet,
  IndentKind,
} from './lib/types';
