import fs from 'fs';
import path from 'path';
import toml from '@iarna/toml';

import type {
  TrugConfig,
  VaultConfig,
  SemTreeConfig,
  AttrConfig,
  LintConfig,
  DocConfig,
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

export const DEFAULT_CONFIG: TrugConfig = parsed;
export const DEFAULT_VAULT: VaultConfig = parsed.vault ?? {};
export const DEFAULT_SEMTREE: SemTreeConfig = parsed.semtree ?? {};
export const DEFAULT_ATTR: AttrConfig = parsed.attr ?? {};
export const DEFAULT_LINT: LintConfig = parsed.lint ?? {};
export const DEFAULT_DOC: DocConfig = parsed.doc ?? {};
