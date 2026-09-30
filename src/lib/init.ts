import toml from '@iarna/toml';

// types

export interface RegistryEntry {
  name: string;
  description: string;
  audience?: string;
}

// registry

/**
 * Parse a starter-registry TOML string into its `[[bed]]` entries: the fs-free
 * half of `tendr init` / garden-init (fetch + scaffold live in each consumer;
 * fuller scaffold API: design--init.md). Empty or bed-less content yields [].
 * Malformed TOML THROWS with context: a corrupt registry is a real error, not
 * an empty one, so it never masks as "no starters" (callers decide whether to
 * surface it or degrade).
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
