/**
 * Node.js entry point — re-exports everything from main plus fs-dependent APIs.
 * Import from '@wikibonsai/trug/node' for the full API.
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
  DEFAULT_DOC,
} from './lib/defaults-node';
