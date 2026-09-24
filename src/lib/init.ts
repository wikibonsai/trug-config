/**
 * Starter-registry parsing for `tendr init` (and the app's garden-init). The
 * registry is a TOML list of available starter "beds"; this is the fs-free
 * parser half, safe in the browser entry. The fetch + scaffold side lives in
 * each consumer (cli/app). The fuller scaffold + config-builder API (fs +
 * import.meta) stays parked on feat_init until a consumer imports it
 * cross-package (see wikibonsai/_roadmap/design--init.md).
 */
import toml from '@iarna/toml';

// types

export interface RegistryEntry {
  name: string;
  description: string;
  audience?: string;
}

// registry

/**
 * Parse a starter-registry TOML string into its `[[bed]]` entries. Empty or
 * bed-less content yields []. Malformed TOML THROWS with context: a corrupt
 * registry is a real error, not an empty one, so it never masks as "no
 * starters" (callers decide whether to surface it or degrade).
 */
export function parseRegistry(content: string): RegistryEntry[] {
  if (!content.trim()) return [];
  let data: { bed?: RegistryEntry[] };
  try {
    data = toml.parse(content) as unknown as { bed?: RegistryEntry[] };
  } catch (e) {
    throw new Error(`parseRegistry: malformed starter registry toml: ${(e as Error).message}`);
  }
  return data.bed ?? [];
}
