export {
  loadConfigFromString,
} from './lib/load';

export {
  DEFAULT_CONFIG_PATH,
  DEFAULT_DOCTYPE_PATH,
  DEFAULT_CONFIG,
  DEFAULT_GARDEN,
  DEFAULT_AUTH,
  DEFAULT_FORMAT,
  DEFAULT_DOC,
  DEFAULT_REL,
  DEFAULT_ATTR,
  // backwards compat
  DEFAULT_LINT,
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

// init functions (buildConfig, scaffold, etc.) require Node fs.
// Available via '@wikibonsai/trug/node'.
// Types are re-exported here since they're fs-free.
export type {
  InitAnswers,
  RegistryEntry,
} from './lib/init';

export type {
  TrugConfig,
  GardenConfig,
  AuthConfig,
  FormatConfig,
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
