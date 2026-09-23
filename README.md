# trug

[![A WikiBonsai Project](https://img.shields.io/badge/%F0%9F%8E%8B-A%20WikiBonsai%20Project-brightgreen)](https://github.com/wikibonsai/wikibonsai)
[![NPM package](https://img.shields.io/npm/v/@wikibonsai/trug)](https://npmjs.org/package/@wikibonsai/trug)

Config handler that reads configs (`config.toml`) and returns a typed settings hash.

Supports both TOML and YAML formats.

🧰 Config the rig of your [🎋 WikiBonsai](https://github.com/wikibonsai/wikibonsai) digital garden.

## Install

```bash
$ npm install @wikibonsai/trug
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
  engine      = "caml"
  caml_prefix = true
  caml_space  = "pretty"
  caml_list   = "mkdn"

[lint]
  case_file   = "kebab-case"
  case_header = "kebab-case"
  indent_kind = "space"
  indent_size = 2
  mkdn_bullet = "dash"
```

The `[doc.kind.<name>]` section is optional (consumed app-side for template location + colors):

```toml
[doc.kind.default]
  path  = "/"
  color = "#3e5c50"
[doc.kind.template]
  path   = "/template/"
  prefix = "t."
  icon   = "🧩"
  color  = "#F8F0E3"
[doc.kind.zombie]
  icon  = "🧟"
  color = "#959DA5"
```

#### Sections

The config is organized by function: what the vault is, how it is structured, how its attributes serialize, and what the linter enforces.

##### **`[vault]`**

Vault identity and membership.

- **`title`**: vault name. String, defaults to `"wikibonsai"`.
- **`include`** / **`exclude`**: file globs deciding vault membership. String arrays.
- **`index`**: index storage mode. `"file"`, `"cache"`, or `"db"`.

##### **`[semtree]`**

The semantic-tree hierarchy.

- **`root`**: root index filename. String, defaults to `"i.root"`.
- **`include`** / **`exclude`**: tree-scope filter, deciding which index files participate in the hierarchy. String arrays.

##### **`[attr]`**

Attribute serialization: how a vault's attributes are written.

- **`engine`**: which serializer is authoritative. `"caml"` or `"yaml"`. Defaults to `"caml"`.
- **`caml_prefix`**: caml colon prefix (`":type::"` vs `"type::"`). Boolean, defaults to `true`. (caml only)
- **`caml_space`**: caml whitespace. `"pretty"`, `"pad"`, or `"none"`. Defaults to `"pretty"`. (caml only)
- **`caml_list`**: caml list rendering. `"mkdn"` (bullet list) or `"comma"` (inline). Defaults to `"mkdn"`. (caml only)

##### **`[lint]`**

General markdown formatting the linter enforces, plus quality checks. `case_*` and `indent_*` are also consumed at write-time by their owning lib (wikirefs slug resolution; semtree tree-depth parsing).

- **`case_file`**: filename casing. `"Title Case"`, `"lower case"`, `"kebab-case"`, or `"snake_case"`. Defaults to `"kebab-case"`.
- **`case_header`**: header-anchor casing. Same options as `case_file`. Defaults to `"kebab-case"`.
- **`mkdn_bullet`**: markdown bullet style. `"dash"`, `"asterisk"`, `"plus"`, or `"none"`. Defaults to `"dash"`.
- **`indent_kind`**: indentation character. `"space"` or `"tab"`. Defaults to `"space"`.
- **`indent_size`**: indentation width. Positive integer, defaults to `2`.
- **`col_width`**: max line length. Positive integer. (check only)
- **`strict`** / **`spell`** / **`grammar`**: quality-check toggles. Booleans. (check only)

##### **`[doc.kind.<name>]`**

Doctype presentation consumed app-side. Each accepts `path`, `prefix`, `icon`, and `color`. (The default and template doctype rows themselves live in almanac `t.doc.toml`; title casing lives on the almanac `t.attr.toml` title row.)

### Load

Load configs from TOML or YAML files. Returns an empty object if the file doesn't exist.

#### `loadConfig()`

```typescript
import { loadConfig } from 'trug';
import type { TrugConfig } from 'trug';

const config: TrugConfig = loadConfig('./config.toml');
// config = {
//   vault:   { title: 'wikibonsai', index: 'file' },
//   semtree: { root: 'i.root' },
//   attr:    { engine: 'caml', caml_prefix: true, caml_space: 'pretty', caml_list: 'mkdn' },
//   lint:    { case_file: 'kebab-case', indent_size: 2, mkdn_bullet: 'dash', ... },
//   doc:     { kind: { default: { path: '/' }, template: { prefix: 't.' }, ... } },
// }
```

#### `loadConfigFromString()`

Parse a config string directly. Pass the file extension (`.toml`, `.yaml`, `.yml`) to select the parser.

```typescript
import { loadConfigFromString } from 'trug';

const content: string = '[vault]\n'
                      + 'title = "my-vault"\n';
const config: TrugConfig = loadConfigFromString(content, '.toml');
// config = {
//   vault: { title: 'my-vault' },
// }
```

The parser is forward-only: it reads exactly the sections below. Unknown sections parse through untouched but are not interpreted.

### Defaults

Defaults can be read from package constants for testing and validation purposes.

```typescript
import { DEFAULT_CONFIG, DEFAULT_VAULT, DEFAULT_SEMTREE, DEFAULT_ATTR, DEFAULT_LINT, DEFAULT_DOC } from 'trug';

// section defaults (loaded from src/default/config.toml)
DEFAULT_VAULT.title;        // 'wikibonsai'
DEFAULT_SEMTREE.root;       // 'i.root'
DEFAULT_ATTR.engine;        // 'caml'
DEFAULT_LINT.indent_size;   // 2
```

### Checks

Validates config values. Returns a `CheckResult` with `errors` (invalid enum values) and `warnings`.

| Skip name | Level | Description |
|-----------|-------|-------------|
| `format-values` | error | Enum validation for the `[lint]` (case, indent, bullet, col_width) and `[attr]` (engine, caml_space, caml_list) fields |

#### `check()`

```typescript
import { check } from 'trug';
import type { CheckResult } from 'trug';

const result: CheckResult = check(config);
// result = {
//   errors:   [{ rule: 'lint-case-file', message: 'case_file "INVALID" must be one of: ...' }],
//   warnings: [],
// }
```

Skip specific validators with the `skip` option:

```typescript
const skipped: CheckResult = check(config, { skip: ['format-values'] });
// skipped = { errors: [], warnings: [] }
```
