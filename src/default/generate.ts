/**
 * pre-compile step: parse default/config.toml ONCE, at build time, and emit
 * defaults.ts as plain typed constants, so runtime code never touches the
 * filesystem for default values. Run via `yarn gen:defaults`;
 * `yarn verify:defaults` regenerates and fails on drift
 */

import fs from 'fs';
import path from 'path';
import toml from '@iarna/toml';

import type { TrugConfig } from '../lib/types';

/** serialize a parsed toml value as stylistic-conformant TS source */
function tsLiteral(value: unknown, indent: string): string {
  if (typeof value === 'string') {
    return `'${value.replace(/\\/g, '\\\\').replace(/'/g, '\\\'')}'`;
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  if (Array.isArray(value)) {
    if (value.length === 0) { return '[]'; }
    const inner: string = indent + '  ';
    const items: string = value.map((v: unknown): string => `${inner}${tsLiteral(v, inner)},`)
                               .join('\n');
    return '[\n' + items + `\n${indent}]`;
  }
  if (value !== null && typeof value === 'object') {
    const entries: [string, unknown][] = Object.entries(value);
    if (entries.length === 0) { return '{}'; }
    const inner: string = indent + '  ';
    const body: string = entries.map(([k, v]: [string, unknown]): string => {
      const key: string = /^[A-Za-z_$][\w$]*$/.test(k) ? k : `'${k}'`;
      return `${inner}${key}: ${tsLiteral(v, inner)},`;
    }).join('\n');
    return '{\n' + body + `\n${indent}}`;
  }
  throw new Error(`generate-defaults: unsupported toml value: ${String(value)}`);
}

/** one line of file text as a quoted literal; double quotes only when they avoid an escape */
function quotePiece(piece: string): string {
  const quote: string = piece.includes('\'') && !piece.includes('"') ? '"' : '\'';
  const escaped: string = piece.replaceAll('\\', '\\\\')
                               .replaceAll(quote, '\\' + quote)
                               .replaceAll('\n', '\\n');
  return quote + escaped + quote;
}

/** file text as per-line concatenation, each piece ending on its run of line breaks */
function concatLiteral(text: string): string {
  return text.split(/(?<=\n)(?=[^\n])/)
             .map(quotePiece)
             .join('\n+ ');
}

/** one exported section constant: `DEFAULT_<SECTION>` over `DEFAULT_CONFIG.<section>` */
function sectionConst(name: string, type: string, section: string, present: boolean): string {
  const value: string = present ? `DEFAULT_CONFIG.${section} ?? {}` : '{}';
  return `/** Default \`[${section}]\` section values. */\n`
       + `export const ${name}: ${type} = ${value};\n`;
}

function main(): void {
  const tomlPath: string = path.join(__dirname, 'config.toml');
  const outPath: string = path.join(__dirname, 'defaults.ts');
  const source: string = fs.readFileSync(tomlPath, 'utf8');
  // `[TODO]` lines are a work-in-progress scratchpad: kept in the source config.toml, but
  // dropped from BOTH generated artifacts (the parsed defaults AND the planting template) so
  // they never reach a released/exported config. Filter the raw text once, before both uses,
  // so the two can't skew.
  const raw: string = source.split('\n')
                            .filter((line: string): boolean => !line.includes('[TODO]'))
                            .join('\n');
  const parsed: TrugConfig = toml.parse(raw) as unknown as TrugConfig;

  const out: string = [
    '/**',
    ' * GENERATED from default/config.toml by generate.ts; do not edit.',
    ' * Regen: `yarn gen:defaults` (drift gate: `yarn verify:defaults`).',
    ' */',
    '',
    'import type {',
    '  TrugConfig,',
    '  VaultConfig,',
    '  KnowtreeConfig,',
    '  AttrConfig,',
    '  LintConfig,',
    '} from \'../lib/types\';',
    '',
    '/**',
    ' * Raw text of the default config.toml, embedded at build time:',
    ' * the COMMENTED template (option lists + explanations) for planting a fresh user config.',
    ' */',
    'export const DEFAULT_CONFIG_TOML: string =',
    `  ${concatLiteral(raw)};`,
    '',
    '/** The full default config, parsed from default/config.toml at BUILD time (no runtime fs). */',
    `export const DEFAULT_CONFIG: TrugConfig = ${tsLiteral(parsed, '')};`,
    '',
    sectionConst('DEFAULT_VAULT', 'VaultConfig', 'vault', parsed.vault !== undefined),
    sectionConst('DEFAULT_KNOWTREE', 'KnowtreeConfig', 'knowtree', parsed.knowtree !== undefined),
    sectionConst('DEFAULT_ATTR', 'AttrConfig', 'attr', parsed.attr !== undefined),
    sectionConst('DEFAULT_LINT', 'LintConfig', 'lint', parsed.lint !== undefined),
  ].join('\n');

  fs.writeFileSync(outPath, out);
  console.log(`generated ${path.relative(process.cwd(), outPath)} from config.toml`);
}

main();
