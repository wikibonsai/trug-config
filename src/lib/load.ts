/** Parse config strings (TOML or YAML) into TrugConfig, fs-free. */

import toml from '@iarna/toml';
import * as yaml from 'js-yaml';

import type { TrugConfig } from './types';


/**
 * Parse a config string directly (for consumers who already have the content).
 * No filesystem dependency; safe for browser/bundled environments.
 * @param content - raw file content
 * @param ext - file extension (e.g. '.toml', '.yaml', '.yml')
 */
export function loadConfigFromString(content: string, ext: string): TrugConfig {
  return parseConfigString(content, ext);
}

function parseConfigString(content: string, ext: string): TrugConfig {
  if (ext === '.toml') {
    const data: any = toml.parse(content);
    if (data !== undefined && data !== null) { return data as TrugConfig; }
  }
  if (ext === '.yaml' || ext === '.yml') {
    const data: any = yaml.load(content);
    if (data !== undefined && data !== null) { return data as TrugConfig; }
  }
  return {};
}
