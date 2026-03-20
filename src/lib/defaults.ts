import fs from 'fs';
import path from 'path';
import toml from '@iarna/toml';

import type {
  TrugConfig,
  GardenConfig,
  AuthConfig,
  FormatConfig,
  DocConfig,
  RelConfig,
  AttrConfig,
} from './types';

export const DEFAULT_CONFIG_PATH: string = './config.toml';
export const DEFAULT_DOCTYPE_PATH: string = './t.doc.toml';

function findDefaultFile(filename: string): string {
  // source: __dirname = src/lib/ → ../default/filename
  const srcPath: string = path.join(__dirname, '..', 'default', filename);
  if (fs.existsSync(srcPath)) return srcPath;
  // dist: __dirname = dist/ → default/filename (copied during build)
  const distPath: string = path.join(__dirname, 'default', filename);
  if (fs.existsSync(distPath)) return distPath;
  return '';
}

const configTomlPath: string = findDefaultFile('config.toml');
const parsed: TrugConfig = configTomlPath
  ? toml.parse(fs.readFileSync(configTomlPath, 'utf8')) as unknown as TrugConfig
  : {};

export const DEFAULT_CONFIG: TrugConfig = parsed;
export const DEFAULT_GARDEN: GardenConfig = parsed.garden ?? {};
export const DEFAULT_AUTH: AuthConfig = parsed.auth ?? {};
export const DEFAULT_FORMAT: FormatConfig = parsed.format ?? {};
export const DEFAULT_DOC: DocConfig = parsed.doc ?? {};
export const DEFAULT_REL: RelConfig = parsed.rel ?? {};
export const DEFAULT_ATTR: AttrConfig = parsed.attr ?? {};

// backwards compat
/** @deprecated Use `DEFAULT_FORMAT` instead. */
export const DEFAULT_LINT: FormatConfig = DEFAULT_FORMAT;
