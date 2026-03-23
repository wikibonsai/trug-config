import fs from 'fs';
import path from 'path';

import toml from '@iarna/toml';
import * as yaml from 'js-yaml';

import type { TrugConfig } from './types';
import { DEFAULT_CONFIG_PATH } from './defaults';


/**
 * Load a config file from the given path (or default).
 * Supports TOML (.toml) and YAML (.yaml, .yml).
 * Returns a parsed TrugConfig object, or an empty object on failure.
 */
export function loadConfig(uri?: string): TrugConfig {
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
export function loadConfigFromString(content: string, ext: string): TrugConfig {
  return parseConfigString(content, ext);
}

function migrateDeprecated(config: TrugConfig): TrugConfig {
  // [lint] → [format] migration
  if (config.lint && !config.format) {
    console.warn('trug: found [lint] in config — please rename to [format]');
    config.format = config.lint;
  }

  // [doc.status] → [doc.state] migration
  // Keep `doc.status` for compatibility, but ensure `doc.state` exists.
  if ((config.doc as any)?.status !== undefined) {
    console.warn('trug: found [doc.status] in config — please rename to [doc.state]');
    if ((config.doc as any)?.state === undefined) {
      (config.doc as any).state = (config.doc as any).status;
    }
  }
  return config;
}

function parseConfigString(content: string, ext: string): TrugConfig {
  let config: TrugConfig | undefined;
  if (ext === '.toml') {
    const data: any = toml.parse(content);
    if (data !== undefined && data !== null) { config = data as TrugConfig; }
  }
  if (!config && (ext === '.yaml' || ext === '.yml')) {
    const data: any = yaml.load(content);
    if (data !== undefined && data !== null) { config = data as TrugConfig; }
  }
  if (config) {
    return migrateDeprecated(config);
  }
  return {};
}
