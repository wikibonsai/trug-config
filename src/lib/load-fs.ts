import type { TrugConfig } from './types';
import { DEFAULT_CONFIG_PATH } from './defaults';
import { loadConfigFromString } from './load';
import type { CheckMessage } from './validate';


/** loadConfig's result: the parsed config, plus what stopped it being read */
export interface LoadResult {
  data: TrugConfig;
  errors: CheckMessage[];
}

/**
 * Load a config file from the given path (or default).
 * Supports TOML (.toml) and YAML (.yaml, .yml).
 * A missing file is an empty config with no errors. A file that is present but unreadable
 * returns `errors` naming it. A file that does not parse, holds yaml whose top level is not a
 * mapping, or has an extension other than .toml, .yaml or .yml (in any case), throws.
 *
 * Requires Node.js fs; not available in browser environments.
 * Use loadConfigFromString() for browser/bundled contexts.
 */
export function loadConfig(uri?: string): LoadResult {
  // dynamic require to prevent bundlers from hoisting fs into the module scope
  /* eslint-disable @typescript-eslint/no-require-imports */
  const fs: typeof import('fs') = require('fs');
  const path: typeof import('path') = require('path');
  /* eslint-enable @typescript-eslint/no-require-imports */
  const useUri: string = uri || DEFAULT_CONFIG_PATH;
  let content: string;
  try {
    content = fs.readFileSync(useUri, 'utf8');
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') { return { data: {}, errors: [] }; }
    const detail: string = e instanceof Error ? e.message : String(e);
    return {
      data: {},
      errors: [{ rule: 'unreadable', message: `failed to read ${useUri}: ${detail}` }],
    };
  }
  return { data: loadConfigFromString(path.extname(useUri), content), errors: [] };
}
