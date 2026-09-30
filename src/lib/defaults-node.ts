/** Default config VALUES, parsed at load from the shipped src/default/config.toml (fs-dependent). */

import fs from 'fs';
import path from 'path';
import toml from '@iarna/toml';

import type {
  TrugConfig,
  VaultConfig,
  SemTreeConfig,
  AttrConfig,
  LintConfig,
} from './types';


function findDefaultFile(filename: string): string {
  const srcPath: string = path.join(__dirname, '..', 'default', filename);
  if (fs.existsSync(srcPath)) return srcPath;
  const distPath: string = path.join(__dirname, 'default', filename);
  if (fs.existsSync(distPath)) return distPath;
  return '';
}

const configTomlPath: string = findDefaultFile('config.toml');
const parsed: TrugConfig = configTomlPath
  ? toml.parse(fs.readFileSync(configTomlPath, 'utf8')) as unknown as TrugConfig
  : {};

/** The full parsed default config. */
export const DEFAULT_CONFIG: TrugConfig = parsed;
/** Default `[vault]` section values. */
export const DEFAULT_VAULT: VaultConfig = parsed.vault ?? {};
/** Default `[semtree]` section values. */
export const DEFAULT_SEMTREE: SemTreeConfig = parsed.semtree ?? {};
/** Default `[attr]` section values. */
export const DEFAULT_ATTR: AttrConfig = parsed.attr ?? {};
/** Default `[lint]` section values. */
export const DEFAULT_LINT: LintConfig = parsed.lint ?? {};
