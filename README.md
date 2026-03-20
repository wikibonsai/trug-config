# trug

[![A WikiBonsai Project](https://img.shields.io/badge/%F0%9F%8E%8B-A%20WikiBonsai%20Project-brightgreen)](https://github.com/wikibonsai/wikibonsai)
[![NPM package](https://img.shields.io/npm/v/trug)](https://npmjs.org/package/trug)

Config handler that reads configs (`config.toml` or `config.yaml`) and returns a typed settings hash.

Supports both TOML and YAML formats.

🧰 Config the rig of your [🎋 WikiBonsai](https://github.com/wikibonsai/wikibonsai) digital garden.

## Install

```bash
npm install trug
```

## Usage

### Load

#### From A File

Load a config from a TOML or YAML file. Returns an empty object if the file doesn't exist.

```typescript
import { loadConfig, DEFAULT_CONFIG, DEFAULT_GARDEN, DEFAULT_FORMAT, DEFAULT_DOC, DEFAULT_REL, DEFAULT_ATTR } from 'trug';
import type { TrugConfig } from 'trug';

const config: TrugConfig = loadConfig('./config.toml');

// section defaults (loaded from src/default/config.toml)
DEFAULT_GARDEN.title;               // 'wikibonsai'
DEFAULT_FORMAT.indent_size;         // 2
DEFAULT_DOC.kind?.template?.prefix; // 't.'
DEFAULT_REL.kind?.fam?.parent?.sync;// 'hypernym'
DEFAULT_ATTR.id?.size;              // 21
```

#### From String

Parse a config string directly. Pass the file extension (`.toml`, `.yaml`, `.yml`) to select the parser.

```typescript
import { loadConfigFromString } from 'trug';

const content: string = '[garden]\ntitle = "my-garden"\nroot = "i.bonsai"\n';
const config: TrugConfig = loadConfigFromString(content, '.toml');
```

### Checks

`check()` validates config values and structure. It returns a `CheckResult` with `errors` (invalid values) and `warnings` (deprecated keys, missing sync targets). Optionally pass `relData` to cross-validate sync targets against known reltype names.

```typescript
import { check } from 'trug';
import type { CheckResult } from 'trug';

const result: CheckResult = check(config);
// or with reltype cross-validation:
const crossResult: CheckResult = check(config, relData);
```

| Skip name | Level | Description |
|-----------|-------|-------------|
| `deprecated-keys` | warning | Warns if `[lint]` key exists (renamed to `[format]`) |
| `format-values` | error | Enum validation for case, indent, bullet, attrs fields |
| `sync-targets` | warning | Sync target values should reference known reltype names |

Skip specific validators with the `skip` option:

```typescript
const skipped: CheckResult = check(config, relData, { skip: ['deprecated-keys'] });
```

## Config Structure

```toml
[garden]
  title   = "wikibonsai"
  root    = "i.bonsai"
  index   = "file"
  confirm = true
  save    = "auto"

[auth]
  mode     = "user"
  owner    = ""
  agent    = ""
  password = false

[format]
  case_title  = "Title Case"
  case_file   = "kabob-case"
  mkdn_bullet = "dash"
  indent_kind = "space"
  indent_size = 2
  attrs       = "caml"

[doc]
  [doc.kind]
    [doc.kind.default]
      path  = "/"
      color = "#3e5c50"
    [doc.kind.template]
      path   = "/template/"
      prefix = "t."
      emoji  = "🧩"
      color  = "#F8F0E3"
    [doc.kind.zombie]
      emoji = "🧟"
      color = "#959DA5"
    [doc.kind.media]
      path = "/media/"
  [doc.status]
    [doc.status.orphan]
      color = ""
    [doc.status.isolate]
      color = ""

[rel]
  [rel.kind.fam]
    [rel.kind.fam.parent]
      sync = "hypernym"
    [rel.kind.fam.child]
      sync = "hyponym"
  [rel.kind.ref]
    sync = ["synonym", "antonym"]

[attr]
  [attr.id]
    alphabet = ""
    size     = 21
  [attr.update]
    open = "open"
  [attr.update.timestamp]
    create    = "ctime"
    modified  = "mtime"
    viewed    = "vtime"
    published = "ptime"
  [attr.update.date]
    create    = "cdate"
    modified  = "mdate"
    viewed    = "vdate"
    published = "pdate"
```

### Sections

- **`[garden]`** — garden identity and behavior (title, root node, save mode)
- **`[auth]`** — access control (user vs agent mode, owner/agent names)
- **`[format]`** — formatting preferences (case, indentation, attribute syntax)
- **`[doc]`** — document kinds (default, template, media) and statuses (orphan, isolate, zombie)
- **`[rel]`** — relationship kinds and sync mappings (tree <-> attribute sync)
- **`[attr]`** — attribute automation (id generation, auto-timestamps)

## Format Value Enums

| Field | Valid values |
|-------|-------------|
| `case_title` | `"Title Case"`, `"lower case"`, `"kabob-case"`, `"snake_case"` |
| `case_file` | `"Title Case"`, `"lower case"`, `"kabob-case"`, `"snake_case"` |
| `indent_kind` | `"space"`, `"tab"` |
| `indent_size` | positive integer |
| `mkdn_bullet` | `"dash"`, `"asterisk"`, `"plus"`, `"none"` |
| `attrs` | `"caml"`, `"yaml"` |

## Deprecations

The `[lint]` config section has been renamed to `[format]`. Loading a config with `[lint]` automatically migrates it to `format` with a deprecation warning.
