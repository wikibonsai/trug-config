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
 * content yields no entries and no errors. Malformed TOML, or a `bed` that is not an array
 * of tables, yields no entries and a `malformed` error, so a corrupt registry never reads
 * as "no starters"
 */
export function parseRegistry(content: string): RegistryResult {
  if (!content.trim()) return { data: [], errors: [] };
  let data: { bed?: unknown };
  try {
    data = toml.parse(content) as { bed?: unknown };
  } catch (e) {
    const message: string = `malformed starter registry toml: ${twine.errMsg(e)}`;
    return { data: [], errors: [{ rule: 'malformed', message }] };
  }
  const bed: unknown = data.bed ?? [];
  const tables: boolean = Array.isArray(bed) && bed.every(
    (entry: unknown): boolean => (typeof entry === 'object')
                              && !Array.isArray(entry)
                              && !(entry instanceof Date),
  );
  if (!tables) {
    const message: string = 'malformed starter registry: bed must be an array of tables';
    return { data: [], errors: [{ rule: 'malformed', message }] };
  }
  return { data: bed as RegistryEntry[], errors: [] };
}
