import type { TrugConfig } from './types';
import { DEFAULT_CONFIG_PATH } from './defaults';
import { loadConfigFromString } from './load';


/**
 * Load a config file from the given path (or default).
 * Supports TOML (.toml) and YAML (.yaml, .yml).
 * Returns a parsed TrugConfig object, or an empty object on failure.
 *
 * Requires Node.js fs — not available in browser environments.
 * Use loadConfigFromString() for browser/bundled contexts.
 */
export function loadConfig(uri?: string): TrugConfig {
  // dynamic require to prevent bundlers from hoisting fs into the module scope
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const fs: typeof import('fs') = require('fs');
  const path: typeof import('path') = require('path');
  const useUri: string = uri || DEFAULT_CONFIG_PATH;
  let content: string;
  try {
    content = fs.readFileSync(useUri, 'utf8');
  } catch (e: any) {
    return {};
  }
  return loadConfigFromString(content, path.extname(useUri));
}
