import toml from '@iarna/toml';
import * as yaml from 'js-yaml';

import type { TrugConfig } from './types';


/**
 * Serialize a config object back to a string — the inverse of loadConfigFromString.
 * No filesystem dependency; safe for browser/bundled environments.
 * @param config - the config object
 * @param ext - target format: 'toml' (default) | 'yaml' | 'yml' (a leading dot is fine)
 * @returns the serialized config string
 */
export function dumpConfigToString(config: TrugConfig, ext: string = 'toml'): string {
  const e: string = ext.toLowerCase();
  if (e.includes('yaml') || e.includes('yml')) {
    return yaml.dump(config);
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return toml.stringify(config as any);
}
