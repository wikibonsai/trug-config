/**
 * Node.js entry point — re-exports everything from main plus fs-dependent APIs.
 * Import from '@wikibonsai/trug/node' for full API including loadConfig and scaffold.
 */
export * from './index';
export { loadConfig } from './lib/load-fs';
export {
  buildConfig,
  buildConfigToml,
  buildConfigYaml,
  configExt,
  configFilename,
  parseRegistry,
  scaffold,
} from './lib/init';
