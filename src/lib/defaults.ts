/** default config-file paths (no fs dependency) */

/** a config file a vault may contain: its name, format, and the ext the parser takes */
export interface ConfigFile {
  name: string;
  format: 'toml' | 'yaml';
  ext: string;
}

/** config filename. As a load target it means whichever config the vault has */
export const CONFIG_FILE: string = 'config.toml';

/** the config files a vault may contain, in resolution order */
export const CONFIG_FILES: readonly ConfigFile[] = [
  { name: CONFIG_FILE,   format: 'toml', ext: '.toml' },
  { name: 'config.yaml', format: 'yaml', ext: '.yaml' },
  { name: 'config.yml',  format: 'yaml', ext: '.yml' },
];

/** where loadConfig() looks when no uri is given */
export const DEFAULT_CONFIG_PATH: string = `./${CONFIG_FILE}`;
