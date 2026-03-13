import fs from 'fs';
import path from 'path';

import toml from '@iarna/toml';
import * as yaml from 'js-yaml';

import type { RigConfig } from './types';
import { DEFAULT_CONFIG_PATH } from './defaults';


/**
 * Load a config file from the given path (or default).
 * Supports TOML (.toml) and YAML (.yaml, .yml).
 * Returns a parsed RigConfig object, or an empty object on failure.
 */
export function loadConfig(uri?: string): RigConfig {
  const useUri: string = uri || DEFAULT_CONFIG_PATH;
  let content: string;
  try {
    content = fs.readFileSync(useUri, 'utf8');
  } catch (e: any) {
    return {};
  }
  return parseConfigString(content, path.extname(useUri));
}

/**
 * Parse a config string directly (for consumers who already have the content).
 * @param content - raw file content
 * @param ext - file extension (e.g. '.toml', '.yaml', '.yml')
 */
export function loadConfigFromString(content: string, ext: string): RigConfig {
  return parseConfigString(content, ext);
}

function parseConfigString(content: string, ext: string): RigConfig {
  if (ext === '.toml') {
    const data: any = toml.parse(content);
    if (data !== undefined && data !== null) { return data as RigConfig; }
  }
  if (ext === '.yaml' || ext === '.yml') {
    const data: any = yaml.load(content);
    if (data !== undefined && data !== null) { return data as RigConfig; }
  }
  return {};
}
