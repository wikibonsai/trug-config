import toml from '@iarna/toml';
import * as yaml from 'js-yaml';

import type { TrugConfig } from './types';


/**
 * Parse a config string directly (for consumers who already have the content).
 * No filesystem dependency — safe for browser/bundled environments.
 * @param content - raw file content
 * @param ext - file extension (e.g. '.toml', '.yaml', '.yml')
 */
export function loadConfigFromString(content: string, ext: string): TrugConfig {
  return parseConfigString(content, ext);
}

function migrateDeprecated(config: TrugConfig): TrugConfig {
  // [lint] → [format] migration
  if (config.lint && !config.format) {
    // log:warn [deprecated-lint] trug: found [lint] in config — please rename to [format]
    config.format = config.lint;
  }

  // [doc.status] → [doc.state] migration
  // Keep `doc.status` for compatibility, but ensure `doc.state` exists.
  if ((config.doc as any)?.status !== undefined) {
    // log:warn [deprecated-doc-status] trug: found [doc.status] in config — please rename to [doc.state]
    if ((config.doc as any)?.state === undefined) {
      (config.doc as any).state = (config.doc as any).status;
    }
  }

  // `emoji` → `icon` legacy alias (no warning — silently accepted)
  // The field holds the kind/state's display symbol; renamed since it will
  // eventually hold custom svg icons, not just emoji. `icon` wins when both
  // are present; a lone `emoji` still populates `icon`.
  for (const section of ['kind', 'state', 'phase', 'status']) {
    const entries: Record<string, any> | undefined = (config.doc as any)?.[section];
    if (entries === undefined || entries === null) { continue; }
    for (const entry of Object.values(entries)) {
      if (entry && typeof entry === 'object'
          && entry.emoji !== undefined && entry.icon === undefined) {
        entry.icon = entry.emoji;
      }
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
