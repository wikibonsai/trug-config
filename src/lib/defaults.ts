/** Default config-file paths (no fs dependency). */

/** A config file a vault may hold: its name, format, and the ext the parser takes. */
export interface ConfigFile {
  name: string;
  format: 'toml' | 'yaml';
  ext: string;
}

/** The config files a vault may hold, in resolution order. */
export const CONFIG_FILES: readonly ConfigFile[] = [
  { name: 'config.toml', format: 'toml', ext: '.toml' },
  { name: 'config.yaml', format: 'yaml', ext: '.yaml' },
  { name: 'config.yml',  format: 'yaml', ext: '.yml' },
];

/** Where loadConfig() looks when no uri is given. */
export const DEFAULT_CONFIG_PATH: string = './config.toml';
/** The doctype-schema file's conventional location. */
export const DEFAULT_DOCTYPE_PATH: string = './t.doc.toml';
