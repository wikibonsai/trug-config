/** Default config-file paths (no fs dependency). */

/** A config file a vault may hold: its name, format, and the ext the parser takes. */
export interface ConfigFile {
  name: string;
  format: 'toml' | 'yaml';
  ext: string;
}

/** config filename. As a load target it means whichever config the vault holds. */
export const CONFIG_FILE: string = 'config.toml';

/** The config files a vault may hold, in resolution order. */
export const CONFIG_FILES: readonly ConfigFile[] = [
  { name: CONFIG_FILE,   format: 'toml', ext: '.toml' },
  { name: 'config.yaml', format: 'yaml', ext: '.yaml' },
  { name: 'config.yml',  format: 'yaml', ext: '.yml' },
];

/** Where loadConfig() looks when no uri is given. */
export const DEFAULT_CONFIG_PATH: string = `./${CONFIG_FILE}`;
