# trug-config

[![A WikiBonsai Project](https://img.shields.io/badge/%F0%9F%8E%8B-A%20WikiBonsai%20Project-brightgreen)](https://github.com/wikibonsai/wikibonsai)
[![underhood: no magic](https://underhood-badge.netlify.app/badges/code-only.svg)](https://underhood-badge.netlify.app)
[![NPM package](https://img.shields.io/npm/v/@wikibonsai/trug-config)](https://npmjs.org/package/@wikibonsai/trug-config)

Config handler that reads configs (`config.toml`) and returns a typed settings hash. It can also validate a config, edit it without losing comments, and decide which files belong to a vault.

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
name        = "wikibonsai"
include     = []
exclude     = [
  '**/.*',
  '**/node_modules',
]

[lint]
case_file   = "kebab-case"
case_header = "kebab-case"
indent_kind = "space"
indent_size = 2
mkdn_bullet = "dash"

[attr]
engine      = "caml"

[attr.caml]
prefix      = true
space       = "pretty"
list        = "mkdn"

[knowtree]
root        = "i.root"

[knowtree.roles]
branch      = "index"
leaf        = "entry"

[jot]
target      = "inbox"
inbox       = "_jot"
prefix      = "jot:"
bullet      = true
pad         = true
```

The config contains what every tool must agree on to read and write a vault's files the same way: vault scope, tree scope, attr serialization, and lint. Doctypes and attrtypes are declared in their own files (`t.doc.toml` / `t.attr.toml`).

#### Sections

The config is organized by function: what the vault is, how it is structured, how its attributes serialize, and what the linter enforces.

##### **`[vault]`**

Vault identity and scope.

- **`name`**: vault name. String, defaults to `"wikibonsai"`.
- **`include`** / **`exclude`**: gitignore patterns deciding which files are in the vault. String arrays. `exclude` drops what it matches; `include` re-admits a matched file or folder, never anything under an excluded folder. A config without `exclude` reads the default list above; one that sets it replaces the whole list. A `.tendr` folder is never in the vault, whatever the lists say. See [Vault Scope](#vault-scope) for the pattern rules.
- **`index`**: index storage mode. `"file"`, `"cache"`, or `"db"`.

##### **`[knowtree]`**

The knowledge-tree hierarchy.

- **`root`**: root index filename. String, defaults to `"i.root"`.
- **`include`** / **`exclude`**: tree-scope filter, deciding which index files participate in the hierarchy. String arrays. The filter is "soft" and applied after the `[vault]` scope: an excluded index file's branch drops out of the tree while its notes stay indexed, linkable, and searchable (they surface as orphans).

##### **`[knowtree.roles]`**

Which doctype plays each tree role.

- **`branch`**: the index files that seed the tree. Defaults to `"index"`.
- **`leaf`**: the terminal entries. Defaults to `"entry"`.

##### **`[attr]`**

Attribute serialization: how a vault's attributes are written.

- **`engine`**: which serializer is authoritative. `"caml"` or `"yaml"`. Defaults to `"caml"`.

##### **`[attr.caml]`**

CAML line style, nested under its engine's name (meaningless under yaml).

- **`prefix`**: caml colon prefix (`":type::"` vs `"type::"`). Boolean, defaults to `true`.
- **`space`**: caml whitespace. `"pretty"`, `"pad"`, or `"none"`. Defaults to `"pretty"`.
- **`list`**: caml list rendering. `"mkdn"` (bullet list) or `"comma"` (inline). Defaults to `"mkdn"`.

##### **`[lint]`**

General markdown formatting the linter enforces, plus quality checks. `case_*` and `indent_*` are also consumed at write-time by their owning lib (wikirefs slug resolution; knowtree tree-depth parsing).

The `case_*` rules lint text inside wikirefs: `case_file` the filename text of `[[wikilinks]]`, `case_header` the `#header` fragment of `[[ref#header]]`. Both accept the full case set from [twine-utils `applyCase`](https://github.com/wikibonsai/twine-utils#applyCase) (`"UPPER CASE"`, `"Title Case"`, `"Train-Case"`, `"Macro_Case"`, `"lower case"`, `"kebab-case"`, `"snake_case"`, `"camelCase"`, `"PascalCase"`, `"none"`). `"none"` means no vault-wide rule: nothing is linted or re-cased.

- **`case_file`**: wikilink filename casing. Defaults to `"kebab-case"`.
- **`case_header`**: wikiref header-fragment casing. Same options. Defaults to `"kebab-case"`.
- **`mkdn_bullet`**: markdown bullet style. `"dash"`, `"asterisk"`, `"plus"`, or `"none"`. Defaults to `"dash"`.
- **`indent_kind`**: indentation character. `"space"` or `"tab"`. One tab is always one level. Defaults to `"space"`.
- **`indent_size`**: spaces per level. Positive integer, defaults to `2`. It does not apply when `indent_kind` is `"tab"`.
- **`col_width`**: max line length. Positive integer. (check only)
- **`strict`** / **`spell`** / **`grammar`**: quality-check toggles. Booleans. (check only)

##### **`[jot]`**

Quick capture. A jot appends one line to a target note, composed as `<bullet> <prefix> <text>`.

- **`target`**: where a jot with no target note lands. `"inbox"` or `"daily-note"`. Defaults to `"inbox"`.
- **`inbox`**: the inbox note's filename. Defaults to `"_jot"`.
- **`prefix`**: marker placed after the bullet. The default config sets `"jot:"`; absent means none.
- **`bullet`**: lead with the `[lint].mkdn_bullet` character. Boolean, defaults to `true`.
- **`pad`**: add a blank line above the jotted line. Boolean, defaults to `true`.

## System

```mermaid
%% wb:diagram system
%% wb:unbound consumers
%% wb:role green = reads state
%% wb:role blue = stateless compute
flowchart TB
    schema["<b>schema</b><br/>what a config contains<br/>owns: the types, the option lists, the defaults<hr/><i>src/lib/types.ts, src/lib/defaults.ts, src/default/defaults.ts</i>"]

    subgraph work[" "]
        load["<b>load</b><br/>text to config<br/>owns: nothing<hr/><i>src/lib/load.ts</i>"]
        save["<b>save</b><br/>config to text, comments kept<br/>owns: nothing<hr/><i>src/lib/patch.ts, src/lib/dump.ts</i>"]
        check["<b>check</b><br/>validates config values<br/>owns: the rule names<hr/><i>src/lib/validate.ts</i>"]
        access["<b>accessors</b><br/>typed reads, field edits<br/>owns: the fallback values<hr/><i>src/lib/accessors.ts</i>"]
        scope["<b>vault scope</b><br/>which files are in the vault<br/>owns: the matching rules<hr/><i>src/lib/vault-scope.ts</i>"]
        registry["<b>registry</b><br/>parses a starter registry<br/>owns: the entry shape<hr/><i>src/lib/init.ts</i>"]
        load -.->|"text in, config out"| save
    end

    files["<b>file load</b><br/>reads the config file<br/>owns: nothing<hr/><i>src/lib/load-fs.ts</i>"]

    consumers["<b>consumers</b><br/>own the config file"]

    schema -.->|"the types"| load
    schema -.->|"the types, the option lists"| check
    schema -.->|"the types, the defaults"| access
    schema -.->|"the config filenames"| scope

    load -.->|"text in, config out"| files
    files -.->|"path in, config and errors out"| consumers
    load -.->|"text in, config out"| consumers
    save -.->|"text and config in, new text out"| consumers
    check -.->|"config in, check results out"| consumers
    access -.->|"config and field in, a value out"| consumers
    scope -.->|"paths and scope in, the vault's paths out"| consumers
    registry -.->|"registry text in, entries and errors out"| consumers

    style files stroke:#4f9d69,stroke-width:2px,fill:none
    style work stroke:#5a8fd6,stroke-width:2px,fill:none
    style consumers stroke-dasharray:6 4,fill:none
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
- throws: when the file reads but does not parse, has yaml whose top level is not a mapping, or has an extension other than `.toml`, `.yaml` or `.yml` (in any case).

```typescript
import * as trug from '@wikibonsai/trug-config';

const { data: config, errors }: trug.LoadResult = trug.loadConfig('./config.toml');
// config = {
//   vault:   { name: 'wikibonsai', include: [], exclude: ['**/.*', ...] },
//   knowtree: { root: 'i.root', roles: { branch: 'index', leaf: 'entry' } },
//   attr:    { engine: 'caml', caml: { prefix: true, space: 'pretty', list: 'mkdn' } },
//   lint:    { case_file: 'kebab-case', indent_size: 2, mkdn_bullet: 'dash', ... },
// }
```

### `loadConfigFromString()`

```ts
loadConfigFromString(content: string, ext: string): TrugConfig
```

Parse a config string directly (fs-free; safe in browser/bundled contexts).

- `content`: the raw config text.
- `ext`: the file extension (`.toml`, `.yaml`, `.yml`, in any case, the leading dot optional) selecting the parser.
- returns: the parsed `TrugConfig`. Malformed content throws; a parse error is not an empty config. Yaml whose top level is not a mapping throws too, and so does an `ext` other than `.toml`, `.yaml` or `.yml`.

```typescript
import * as trug from '@wikibonsai/trug-config';

const content: string = '[vault]\n'
                      + 'name = "my-vault"\n';
const config: trug.TrugConfig = trug.loadConfigFromString(content, '.toml');
// config = {
//   vault: { name: 'my-vault' },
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
- throws: when `ext` names any other format.

### `patchConfigString()`

```ts
patchConfigString(original: string, config: TrugConfig, ext?: string): string
```

Serialize an edited config back to its file text, rewriting only the lines whose value changed and appending genuinely new keys and sections. Comments, blank lines, key order, and unchanged values stay byte-identical. TOML only; YAML falls back to `dumpConfigToString()`.

- `original`: the current file text.
- `config`: the edited config object.
- `ext`: `'toml'` (default), `'yaml'`, or `'yml'`; a leading dot is accepted.
- returns: the patched file text.
- throws: when the patched TOML would not load back as `config`; the message names the key, or the parse error. Also when `ext` names a format other than toml, yaml or yml.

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
| `format-values` | error | Enum validation for the `[lint]` (case, indent, bullet, col_width) and `[attr]` (engine, caml.space, caml.list), `[vault]` (index) and `[jot]` (target) fields |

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

The `format-values` validator on its own: checks `[lint]`, `[attr]`, `[vault]` and `[jot]` values against the allowed options, only for fields that are present.

- `config`: the parsed config to validate.
- returns: a `CheckResult` of enum violations.

### `parseRegistry()`

```ts
parseRegistry(content: string): RegistryResult
```

Parse a starter-registry TOML string into its `[[bed]]` entries.

- `content`: the raw registry text.
- returns: `{ data, errors }`. `data` is the `RegistryEntry[]` (`{ name, description, audience? }`). Empty or bed-less content yields no entries and no errors. Malformed TOML yields no entries and one `malformed` error carrying the parser's message. A `bed` that is not an array of tables yields no entries and one `malformed` error too, so a corrupt registry never reads as "no starters".

### Accessors

Typed reads over a parsed config: enum-guarded, with the schema's defaults applied.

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

### `getKnowtreeRoot()`

```ts
getKnowtreeRoot(config: TrugConfig): string
```

`[knowtree].root`, the root index filename.

- `config`: the parsed config.
- returns: the root filename; defaults to `'i.root'`.

### `getKnowtreeScope()`

```ts
getKnowtreeScope(config: TrugConfig): { include: string[]; exclude: string[] }
```

`[knowtree].include` / `exclude`, the tree-scope filter.

- `config`: the parsed config.
- returns: the include/exclude lists. An absent key is empty.
- throws: an `Error` naming the key and the type it got when `include` or `exclude` is not a list of strings (`[knowtree].exclude must be a list of patterns, got string`).

### `getVaultScope()`

```ts
getVaultScope(config: TrugConfig): { include: string[]; exclude: string[] }
```

`[vault].include` / `exclude`, the vault-scope filter. Feed the result to `inVault()` / `filterInVault()` / `compileVaultScope()`.

- `config`: the parsed config.
- returns: the include/exclude lists. A config without an `exclude` key reads the default list; one that sets the key replaces the whole list. An absent `include` is empty.
- throws: an `Error` naming the key and the type it got when `include` or `exclude` is not a list of strings (`[vault].exclude must be a list of patterns, got string`).

### `getKnowtreeRoles()`

```ts
getKnowtreeRoles(config: TrugConfig): { branch: string; leaf: string }
```

`[knowtree.roles]`: which doctype name plays each tree role. `branch` is the index files that seed the tree; `leaf` is the terminal entries.

- `config`: the parsed config.
- returns: the role names; defaults are `branch: 'index'`, `leaf: 'entry'`.

### `getBulletChar()`

```ts
getBulletChar(config: TrugConfig): string
```

`[lint].mkdn_bullet` as the actual bullet character.

- `config`: the parsed config.
- returns: `'-'`, `'*'`, or `'+'`; `''` when `'none'`. Defaults to `'-'`.

### `getJotFormat()`

```ts
getJotFormat(config: TrugConfig): JotFormat
```

How a jot line is composed, from `[jot]` with defaults applied. `bullet` is the effective leading bullet: the `[lint].mkdn_bullet` char, or `''` when `[jot].bullet` is false or the bullet is `'none'`. Consumers join `[bullet, prefix, text]` with spaces and append the line to `inbox` or the resolved target.

- `config`: the parsed config.
- returns: `{ target, inbox, prefix, bullet, pad }`; defaults are `target: 'inbox'`, `inbox: '_jot'`, `prefix: ''`, `pad: true`.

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

### `readSubField()`

```ts
readSubField(config: ConfigObj, section: string, sub: string, key: string): string
```

Read a nested `[section.sub].key` as a string; scalars are coerced.

- `config`, `section`, `sub`, `key`: the config object and the nested field address.
- returns: the value as a string, `''` when absent.

### `setSubField()`

```ts
setSubField(config: ConfigObj, section: string, sub: string, key: string, value: string): void
```

Set a nested `[section.sub].key`. An empty value removes the key, and an emptied sub-table is removed too; the section stays for its other keys.

- `config`, `section`, `sub`, `key`: the config object and the nested field address.
- `value`: the new value; `''` prunes.

### `readSubFieldBool()`

```ts
readSubFieldBool(config: ConfigObj, section: string, sub: string, key: string, fallback: boolean): boolean
```

Read a boolean nested `[section.sub].key`.

- `config`, `section`, `sub`, `key`: the config object and the nested field address.
- `fallback`: returned when the key is absent or not a boolean.
- returns: the boolean.

### `setSubFieldBool()`

```ts
setSubFieldBool(config: ConfigObj, section: string, sub: string, key: string, value: boolean): void
```

Set a boolean nested `[section.sub].key`, creating the section and sub-table as needed.

- `config`, `section`, `sub`, `key`: the config object and the nested field address.
- `value`: the boolean to store.

### `readFieldList()`

```ts
readFieldList(config: ConfigObj, section: string, key: string): string[]
```

Read a section field as a string array; non-string entries are dropped.

- `config`, `section`, `key`: the config object and the field address.
- returns: the strings, `[]` when absent.

### `setFieldList()`

```ts
setFieldList(config: ConfigObj, section: string, key: string, values: string[]): void
```

Set a section field to a string array, trimming entries and dropping blank ones. An empty list removes the key so the serialized config stays clean.

- `config`, `section`, `key`: the config object and the field address.
- `values`: the strings to store.

### Vault Scope

Which files enter processing. A file is in the vault by default; `exclude` drops what it matches, and a matched folder takes everything under it; `include` re-admits a matched file or folder, never anything under an excluded folder, since the walk does not enter one; a `.tendr` folder stays out at any depth, whatever the lists say. Patterns follow gitignore rules (the [`ignore`](https://github.com/kaelzhang/node-ignore) package does the matching), relative to the vault root:

- a pattern with no slash before its last character matches at any depth: `drafts`, `drafts/`, `*.log` and `t.book.md` match wherever they sit, so `notes/drafts/a.md` drops too;
- a `**/` lead also reaches any depth: `**/node_modules` matches the folder wherever it sits, `**/.*` every dot path;
- a pattern with a slash in the middle is placed at the root, as in gitignore: `notes/drafts` matches that folder;
- a leading `/` or `./` anchors a pattern to the root: `/drafts` matches the root folder only;
- a trailing `/` matches folders only;
- `*` stays within one segment, `**` spans folders, `?` matches one char;
- matching is case sensitive.

Paths are compared with `/` separators. A path that is empty or climbs above the root (`..`) throws: the filter judges vault paths only.

### `inVault()`

```ts
inVault(path: string, scope: VaultScope, root?: string): boolean
```

Whether a path is in the vault under this scope.

- `path`: the file path, vault-relative, or absolute when `root` is given.
- `scope`: `{ include, exclude }` from `getVaultScope()`.
- `root`: the vault root to relativize an absolute `path` against.
- returns: `true` when the path passes the scope.

### `compileVaultScope()`

```ts
compileVaultScope(scope: VaultScope, root?: string): VaultGate
```

The scope compiled once, for a walk that judges every entry it meets. `VaultGate` has two judgments: `file(path)` answers whether a file is in the vault, as `inVault()` does; `folder(path)` answers whether the walk enters a folder, `false` when the scope excludes it. A host prunes its walk with `folder()`, so an excluded folder's files are never read.

- `scope`: `{ include, exclude }` from `getVaultScope()`.
- `root`: the vault root to relativize absolute paths against.
- returns: the `VaultGate`.

### `filterInVault()`

```ts
filterInVault(files: Record<string, T>, root: string, scope: VaultScope): Record<string, T>
```

Filter an absolute-path keyed map to the vault. Keys are relativized against `root` for matching and returned unchanged, so one relativizer serves every per-file map (contents, mtimes).

- `files`: the map keyed by absolute path.
- `root`: the vault root.
- `scope`: `{ include, exclude }`.
- returns: the entries that pass the scope.

### `filterChangeSet()`

```ts
filterChangeSet(set: ChangeSet, root: string, scope: VaultScope): ChangeSet
```

Filter a `ChangeSet` (`{ added, changed, removed }` path lists) to the vault, so a change journal passes the same gate as a scan.

- `set`: the changed paths by kind.
- `root`: the vault root.
- `scope`: `{ include, exclude }`.
- returns: the change set with out-of-scope paths removed.

### `isConfigFile()`

```ts
isConfigFile(path: string): boolean
```

Whether a path is one of the garden's config files: one of `CONFIG_FILES`, or a type manifest (`t.doc.toml`, `t.attr.toml`). Consumers route a config file's disk change to a config reload instead of the markdown index.

- `path`: the file path.
- returns: `true` for a config file.

### Constants

Schema enum option lists (the single source; the union types derive from them, `check()` validates against them, and settings UIs import them for dropdowns):

- `ENGINES`: `['caml', 'yaml']`
- `CAML_SPACES`: `['pretty', 'pad', 'none']`
- `CAML_LISTS`: `['mkdn', 'comma']`
- `MKDN_BULLETS`: `['dash', 'asterisk', 'plus', 'none']`
- `INDENT_KINDS`: `['space', 'tab']`
- `JOT_TARGETS`: `['inbox', 'daily-note']`
- `INDEX_MODES`: `['file', 'cache', 'db']`

Default paths (fs-free, root entry):

- `CONFIG_FILE`: `'config.toml'`; as a load target it means whichever config the vault has.
- `CONFIG_FILES`: the config files a vault may contain, in resolution order: `config.toml`, `config.yaml`, `config.yml`, each with its `format` and `ext`.
- `DEFAULT_CONFIG_PATH`: `'./config.toml'`, where `loadConfig()` looks when no uri is given.

Default values (plain constants, generated from `default/config.toml` at build time; `yarn verify:defaults` gates drift). `DEFAULT_CONFIG_TOML` is the raw COMMENTED template text (option lists + explanations preserved) for planting a fresh user config; `DEFAULT_CONFIG` is the parsed whole and the per-section constants are its sections; a spec pins that template and values can never skew:

```typescript
import * as trug from '@wikibonsai/trug-config';

trug.DEFAULT_VAULT.name;         // 'wikibonsai'
trug.DEFAULT_KNOWTREE.root;      // 'i.root'
trug.DEFAULT_ATTR.engine;        // 'caml'
trug.DEFAULT_LINT.indent_size;   // 2
```
