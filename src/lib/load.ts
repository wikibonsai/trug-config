/** parse config strings (TOML or YAML) into TrugConfig, fs-free */

import toml from '@iarna/toml';
import * as yaml from 'js-yaml';

import type { TrugConfig } from './types';


/**
 * Parse a config string directly (for consumers who already have the content).
 * No filesystem dependency; safe for browser/bundled environments. Malformed content throws,
 * as does yaml whose top level is not a mapping, or an extension other than .toml, .yaml or .yml
 * @param ext - file extension (e.g. '.toml', '.yaml', '.yml'), any case, leading dot optional
 * @param content - raw file content
 */
export function loadConfigFromString(ext: string, content: string): TrugConfig {
  return parseConfigString(ext, content);
}

function parseConfigString(ext: string, content: string): TrugConfig {
  // an extension in any case, with or without its leading dot, as dump takes it
  const format: string = ext.toLowerCase().replace(/^\./, '');
  if (format === 'toml') {
    const data: any = toml.parse(content);
    return data as TrugConfig;
  }
  if (format === 'yaml' || format === 'yml') {
    const data: unknown = yaml.load(content);
    if (data === undefined || data === null) { return {}; }
    if (typeof data !== 'object' || Array.isArray(data) || data instanceof Date) {
      const got: string = Array.isArray(data) ? 'list'
                        : (data instanceof Date) ? 'date'
                        : typeof data;
      throw new Error(`a yaml config must be a mapping at the top level, got ${got}`);
    }
    return data as TrugConfig;
  }
  throw new Error(`unsupported config extension "${ext}", expected .toml, .yaml or .yml`);
}
