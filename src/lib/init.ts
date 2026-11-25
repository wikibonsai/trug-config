import toml from '@iarna/toml';

export interface RegistryEntry {
  name: string;
  description: string;
  audience?: string;
}

/**
 * Parse a starter-registry TOML string into its `[[bed]]` entries. Empty or bed-less
 * content yields []. Malformed TOML throws, so a corrupt registry never reads as "no starters".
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
