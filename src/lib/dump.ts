import toml from '@iarna/toml';
import * as yaml from 'js-yaml';

import type { TrugConfig } from './types';


/**
 * serialize a config object back to a string: the inverse of loadConfigFromString.
 * No filesystem dependency; safe for browser/bundled environments. `ext` is the target
 * format: 'toml' (default) | 'yaml' | 'yml' (a leading dot is fine); any other format throws
 * @returns the serialized config string
 */
export function dumpConfigToString(config: TrugConfig, ext: string = 'toml'): string {
  const format: string = ext.toLowerCase().replace(/^\./, '');
  if (format === 'yaml' || format === 'yml') { return yaml.dump(config); }
  if (format === 'toml') { return toml.stringify(config as any); }
  throw new Error(`unsupported config format "${ext}", expected toml, yaml or yml`);
}
