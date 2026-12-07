import toml from '@iarna/toml';

import * as twine from '@wikibonsai/twine-utils';

import type { CheckMessage } from './validate';

/** one starter registry `[[bed]]` entry: its name, description and optional audience */
export interface RegistryEntry {
  name: string;
  description: string;
  audience?: string;
}

/** parseRegistry's result: the registry's entries, plus what stopped it being read */
export interface RegistryResult {
  data: RegistryEntry[];
  errors: CheckMessage[];
}

/**
 * parse a starter-registry TOML string into its `[[bed]]` entries. Empty or bed-less
 * content yields no entries and no errors. Malformed TOML yields no entries and a `malformed`
 * error carrying the parser's message, so a corrupt registry never reads as "no starters"
 */
export function parseRegistry(content: string): RegistryResult {
  if (!content.trim()) return { data: [], errors: [] };
  let data: { bed?: RegistryEntry[] };
  try {
    data = toml.parse(content) as unknown as { bed?: RegistryEntry[] };
  } catch (e) {
    const message: string = `malformed starter registry toml: ${twine.errMsg(e)}`;
    return { data: [], errors: [{ rule: 'malformed', message }] };
  }
  return { data: data.bed ?? [], errors: [] };
}
