# trug-config

[![A WikiBonsai Project](https://img.shields.io/badge/%F0%9F%8E%8B-A%20WikiBonsai%20Project-brightgreen)](https://github.com/wikibonsai/wikibonsai)
[![NPM package](https://img.shields.io/npm/v/@wikibonsai/trug-config)](https://npmjs.org/package/@wikibonsai/trug-config)

Config handler that reads configs (`config.toml`) and returns a typed settings hash.

Supports both TOML and YAML formats.

🧰 Config the rig of your [🎋 WikiBonsai](https://github.com/wikibonsai/wikibonsai) knowledge layer.

## Install

```bash
$ npm install @wikibonsai/trug-config
```

## Use

### Config File Structure

The default config is included:

```toml
[vault]
  title   = "wikibonsai"

[semtree]
  root    = "i.root"

[attr]
  engine = "caml"

[attr.caml]
  prefix = true
  space  = "pretty"
  list   = "mkdn"

[lint]
  case_file   = "kebab-case"
  case_header = "kebab-case"
  indent_kind = "space"
  indent_size = 2
  mkdn_bullet = "dash"
```

The config holds the vault's PROPERTIES: what every tool (app, cli, ...) must agree on to read and write its files identically (vault scope, tree scope, attr serialization, lint). WHAT EXISTS (doctypes, attrtypes and their behaviors, including per-attr compute params) is declared in almanac's `t.doc.toml` / `t.attr.toml`, not here.

#### Sections

The config is organized by function: what the vault is, how it is structured, how its attributes serialize, and what the linter enforces.

##### **`[vault]`**

Vault identity and scope.

- **`title`**: vault name. String, defaults to `"wikibonsai"`.
- **`include`** / **`exclude`**: file globs deciding which files are in the vault. String arrays. Dot paths and `node_modules` are never in the vault; `include` can't re-admit them.
- **`index`**: index storage mode. `"file"`, `"cache"`, or `"db"`.

##### **`[semtree]`**

The semantic-tree hierarchy.

- **`root`**: root index filename. String, defaults to `"i.root"`.
- **`include`** / **`exclude`**: tree-scope filter, deciding which index files participate in the hierarchy. String arrays. The filter is "soft" and applied after the `[vault]` scope: an excluded index file's branch drops out of the tree while its notes stay indexed, linkable, and searchable (they surface as orphans).

##### **`[attr]`**

Attribute serialization: how a vault's attributes are written.

- **`engine`**: which serializer is authoritative. `"caml"` or `"yaml"`. Defaults to `"caml"`.

##### **`[attr.caml]`**

CAML line style, nested under its engine's name (meaningless under yaml).

- **`prefix`**: caml colon prefix (`":type::"` vs `"type::"`). Boolean, defaults to `true`.
- **`space`**: caml whitespace. `"pretty"`, `"pad"`, or `"none"`. Defaults to `"pretty"`.
- **`list`**: caml list rendering. `"mkdn"` (bullet list) or `"comma"` (inline). Defaults to `"mkdn"`.

##### **`[lint]`**

General markdown formatting the linter enforces, plus quality checks. `case_*` and `indent_*` are also consumed at write-time by their owning lib (wikirefs slug resolution; semtree tree-depth parsing).

The `case_*` rules lint text inside wikirefs: `case_file` the filename text of `[[wikilinks]]`, `case_header` the `#header` fragment of `[[ref#header]]`. Both accept the full case set from [twine-utils `applyCase`](https://github.com/wikibonsai/twine-utils#applyCase) (`"UPPER CASE"`, `"Title Case"`, `"Train-Case"`, `"Macro_Case"`, `"lower case"`, `"kebab-case"`, `"snake_case"`, `"camelCase"`, `"PascalCase"`, `"none"`). `"none"` means no vault-wide rule: nothing is linted or re-cased.

- **`case_file`**: wikilink filename casing. Defaults to `"kebab-case"`.
- **`case_header`**: wikiref header-fragment casing. Same options. Defaults to `"kebab-case"`.
- **`mkdn_bullet`**: markdown bullet style. `"dash"`, `"asterisk"`, `"plus"`, or `"none"`. Defaults to `"dash"`.
- **`indent_kind`**: indentation character. `"space"` or `"tab"`. One tab is always one level. Defaults to `"space"`.
- **`indent_size`**: spaces per level. Positive integer, defaults to `2`. It does not apply when `indent_kind` is `"tab"`.
- **`col_width`**: max line length. Positive integer. (check only)
- **`strict`** / **`spell`** / **`grammar`**: quality-check toggles. Booleans. (check only)

## System

```mermaid
%% wb:diagram
%% wb:unbound pkgs
flowchart TB
    config["⚙️ config.toml / .yaml"]

    load["load.ts · load-fs.ts<br/><b>loadConfigFromString()</b> · <b>loadConfig()</b> · parse"]
    dump["dump.ts<br/><b>dumpConfigToString()</b> · serialize"]
    validate["validate.ts<br/><b>check()</b> · enum-guarded validation"]
    access["accessors.ts<br/>typed reads (getAttrEngine …) + field editors (readField/setField …)"]
    schema["types.ts · default/<br/>(the schema: types, enum lists, defaults<br/>generated from config.toml at build time)"]
    init["init.ts<br/><b>parseRegistry()</b> · starter registry"]

    subgraph deps["deps"]
        pkgs["twine-utils · @iarna/toml · js-yaml"]
    end

    config --> load
    config --> validate
    dump --> config
    load --> schema
    validate --> schema
    access --> schema
    load -.-> pkgs
    init -.-> pkgs
    validate -.-> pkgs
```

## API

One entry, fs-free at import: default values are constants generated from `default/config.toml` at build time, and only [`loadConfig()`](#loadconfig) touches the filesystem, at call time (browser/bundled consumers simply never call it).

### `loadConfig()`

```ts
loadConfig(uri?: string): LoadResult
```

Load a config file from the given path. Requires Node.js fs at call time (the require is deferred, so importing it is safe anywhere).

- `uri`: the config file path (`.toml`, `.yaml`, `.yml`); defaults to `DEFAULT_CONFIG_PATH`.
- returns: `{ data, errors }`. `data` is the parsed `TrugConfig`. A missing file is `{}` with no errors. A file that is present but unreadable is `{}` with an error naming it.
- throws: when the file reads but does not parse.

```typescript
import * as trug from '@wikibonsai/trug-config';

const { data: config, errors }: trug.LoadResult = trug.loadConfig('./config.toml');
// config = {
//   vault:   { title: 'wikibonsai', index: 'file' },
//   semtree: { root: 'i.root' },
//   attr:    { engine: 'caml', caml_prefix: true, caml_space: 'pretty', caml_list: 'mkdn' },
//   lint:    { case_file: 'kebab-case', indent_size: 2, mkdn_bullet: 'dash', ... },
// }
```

### `loadConfigFromString()`

```ts
loadConfigFromString(content: string, ext: string): TrugConfig
```

Parse a config string directly (fs-free; safe in browser/bundled contexts).

- `content`: the raw config text.
- `ext`: the file extension (`.toml`, `.yaml`, `.yml`) selecting the parser.
- returns: the parsed `TrugConfig`. Malformed content throws; a parse error is not an empty config.

```typescript
import * as trug from '@wikibonsai/trug-config';

const content: string = '[vault]\n'
                      + 'title = "my-vault"\n';
const config: trug.TrugConfig = trug.loadConfigFromString(content, '.toml');
// config = {
//   vault: { title: 'my-vault' },
// }
```

The parser is forward-only: it reads exactly the sections above. Unknown sections parse through untouched but are not interpreted.

### `dumpConfigToString()`

```ts
dumpConfigToString(config: TrugConfig, ext: string = 'toml'): string
```

Serialize a config object back to a string: the inverse of [`loadConfigFromString()`](#loadconfigfromstring).

- `config`: the config object.
- `ext`: the target format, `'toml'` (default) or `'yaml'` / `'yml'` (a leading dot is fine).
- returns: the serialized config string.

### `check()`

```ts
check(config: TrugConfig, opts?: CheckOpts): CheckResult
```

Validate config values.

- `config`: the parsed config to validate.
- `opts`: `{ skip }` naming validators to skip (see the table below).
- returns: a `CheckResult` with `errors` (invalid enum values) and `warnings`, each a `CheckMessage` (`{ rule, message }`).

| Skip name | Level | Description |
|-----------|-------|-------------|
| `format-values` | error | Enum validation for the `[lint]` (case, indent, bullet, col_width) and `[attr]` (engine, caml_space, caml_list) fields |

```typescript
import * as trug from '@wikibonsai/trug-config';

const result: trug.CheckResult = trug.check(config);
// result = {
//   errors:   [{ rule: 'lint-case-file', message: 'case_file "INVALID" must be one of: ...' }],
//   warnings: [],
// }

const skipped: trug.CheckResult = trug.check(config, { skip: ['format-values'] });
// skipped = { errors: [], warnings: [] }
```

### `validateFormatValues()`

```ts
validateFormatValues(config: TrugConfig): CheckResult
```

The `format-values` validator on its own: checks `[lint]` + `[attr]` values against the allowed enums, only for fields that are present.

- `config`: the parsed config to validate.
- returns: a `CheckResult` of enum violations.

### `parseRegistry()`

```ts
parseRegistry(content: string): RegistryEntry[]
```

Parse a starter-registry TOML string into its `[[bed]]` entries (the fs-free half of `tendr init` / garden-init).

- `content`: the raw registry text.
- returns: the `RegistryEntry[]` (`{ name, description, audience? }`). Empty or bed-less content yields `[]`; malformed TOML throws, so a corrupt registry never masks as "no starters".

### Accessors

Typed reads over a parsed config: enum-guarded, with the schema's defaults applied, so consumers don't each re-implement the schema knowledge.

### `getAttrEngine()`

```ts
getAttrEngine(config: TrugConfig): AttrEngine
```

`[attr].engine`, the authoritative attr serializer.

- `config`: the parsed config.
- returns: `'caml'` or `'yaml'`; defaults to `'caml'`.

### `getCamlFormat()`

```ts
getCamlFormat(config: TrugConfig): CamlFormat
```

The CAML write shape from `[attr]`.

- `config`: the parsed config.
- returns: `{ space, prefix, list }`, enum-guarded and defaulted (`pretty` / `true` / `mkdn`).

### `getSemtreeRoot()`

```ts
getSemtreeRoot(config: TrugConfig): string
```

`[semtree].root`, the root index filename.

- `config`: the parsed config.
- returns: the root filename; defaults to `'i.root'`.

### `getSemtreeScope()`

```ts
getSemtreeScope(config: TrugConfig): { include: string[]; exclude: string[] }
```

`[semtree].include` / `exclude`, the tree-scope filter.

- `config`: the parsed config.
- returns: the include/exclude lists, coerced to string arrays.

### `getHeaderFormat()`

```ts
getHeaderFormat(config: TrugConfig): 'html-id' | 'Markdown Text'
```

What a header completion inserts, derived from `[lint].case_header`.

- `config`: the parsed config.
- returns: `'Markdown Text'` when `case_header` is `"Title Case"` (preserves the text verbatim); `'html-id'` for any slug case.

### Field Editors

Generic `[section].key` read/write over a config object (`ConfigObj`), used by config-editor UIs. String setters prune a key set to `''` so the serialized config stays clean; boolean and number variants keep their types (a string read/set would silently retype them).

### `readField()`

```ts
readField(config: ConfigObj, section: string, key: string): string
```

Read a section field as a string.

- `config`: the config object.
- `section` / `key`: the `[section].key` address.
- returns: the value as a string; `''` when absent (scalars are coerced).

### `setField()`

```ts
setField(config: ConfigObj, section: string, key: string, value: string): void
```

Set a section field.

- `config`: the config object (mutated).
- `section` / `key`: the `[section].key` address.
- `value`: the new value; `''` removes the key.

### `readFieldBool()`

```ts
readFieldBool(config: ConfigObj, section: string, key: string, fallback: boolean): boolean
```

Read a boolean section field.

- `config`: the config object.
- `section` / `key`: the `[section].key` address.
- `fallback`: returned when the field is absent or not a real boolean.
- returns: the boolean value.

### `setFieldBool()`

```ts
setFieldBool(config: ConfigObj, section: string, key: string, value: boolean): void
```

Set a boolean section field.

- `config`: the config object (mutated).
- `section` / `key`: the `[section].key` address.
- `value`: the new boolean value.

### `readFieldNumber()`

```ts
readFieldNumber(config: ConfigObj, section: string, key: string, fallback: number): number
```

Read a numeric section field.

- `config`: the config object.
- `section` / `key`: the `[section].key` address.
- `fallback`: returned when the field is absent or non-numeric.
- returns: the numeric value.

### `setFieldNumber()`

```ts
setFieldNumber(config: ConfigObj, section: string, key: string, value: number): void
```

Set a numeric section field.

- `config`: the config object (mutated).
- `section` / `key`: the `[section].key` address.
- `value`: the new numeric value.

### Constants

Schema enum option lists (the single source; the union types derive from them, `check()` validates against them, and settings UIs import them for dropdowns):

- `ENGINES`: `['caml', 'yaml']`
- `CAML_SPACES`: `['pretty', 'pad', 'none']`
- `CAML_LISTS`: `['mkdn', 'comma']`
- `MKDN_BULLETS`: `['dash', 'asterisk', 'plus', 'none']`
- `INDENT_KINDS`: `['space', 'tab']`

Default paths (fs-free, root entry):

- `CONFIG_FILES`: the config files a vault may hold, in resolution order: `config.toml`, `config.yaml`, `config.yml`, each with its `format` and `ext`.
- `DEFAULT_CONFIG_PATH`: `'./config.toml'`, where `loadConfig()` looks when no uri is given.
- `DEFAULT_DOCTYPE_PATH`: `'./t.doc.toml'`, the doctype-schema file's conventional location.

Default values (plain constants, generated from `default/config.toml` at build time; `yarn verify:defaults` gates drift). `DEFAULT_CONFIG_TOML` is the raw COMMENTED template text (option lists + explanations preserved) for planting a fresh user config; the parsed constants are its values, and a spec pins that the two can never skew:

```typescript
import * as trug from '@wikibonsai/trug-config';

trug.DEFAULT_VAULT.title;        // 'wikibonsai'
trug.DEFAULT_SEMTREE.root;       // 'i.root'
trug.DEFAULT_ATTR.engine;        // 'caml'
trug.DEFAULT_LINT.indent_size;   // 2
```
