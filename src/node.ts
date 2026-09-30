/**
 * Node.js entry point — re-exports everything from main plus fs-dependent APIs.
 * Import from '@wikibonsai/trug-config/node' for the full API.
 */
export * from './index';

// fs-dependent: loadConfig reads files from disk
export { loadConfig } from './lib/load-fs';

// fs-dependent: parsed default config values (read from src/default/*.toml)
export {
  DEFAULT_CONFIG,
  DEFAULT_VAULT,
  DEFAULT_SEMTREE,
  DEFAULT_ATTR,
  DEFAULT_LINT,
} from './lib/defaults-node';
