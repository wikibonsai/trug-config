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
  validateDeprecatedKeys,
  validateFormatValues,
  validateStructTargets,
} from './lib/validate';

export type {
  CheckResult,
  CheckMessage,
  CheckOpts,
} from './lib/validate';

export type {
  TrugConfig,
  GardenConfig,
  AuthConfig,
  FormatConfig,
  AttrEngine,
  DocConfig,
  DocKindConfig,
  DocStateConfig,
  RelConfig,
  RelKindConfig,
  FamConfig,
  FamRoleConfig,
  RefKindConfig,
  AttrConfig,
  AttrIdConfig,
  AttrUpdateConfig,
  AttrTimestampConfig,
  // backwards compat
  LintConfig,
} from './lib/types';
