# rig-config

[![A WikiBonsai Project](https://img.shields.io/badge/%F0%9F%8E%8B-A%20WikiBonsai%20Project-brightgreen)](https://github.com/wikibonsai/wikibonsai)
[![NPM package](https://img.shields.io/npm/v/rig-config)](https://npmjs.org/package/rig-config)

Config handler for [wikibonsai](https://github.com/wikibonsai) projects.

Reads configs (`config.toml` or `config.yaml`) and returns a typed settings hash. 

Supports both TOML and YAML formats.

🧰 Config the rig of your [🎋 WikiBonsai](https://github.com/wikibonsai/wikibonsai) digital garden.

## Install

```bash
npm install rig-config
```

## Usage

```typescript
import {
  loadConfig,
  loadConfigFromString,
  DEFAULT_GARDEN,
  DEFAULT_DOC,
  DEFAULT_LINT,
} from 'rig-config';
import type { RigConfig, GardenConfig, LintConfig } from 'rig-config';

// load from file
const config: RigConfig = loadConfig('./config.toml');

// or parse a string directly
const tomlContent = `
[garden]
title = "my-garden"
root = "i.bonsai"
attrs = "caml"

[lint]
indent_kind = "space"
indent_size = 2
`;
const parsed: RigConfig = loadConfigFromString(tomlContent, '.toml');

// access defaults
console.log(DEFAULT_GARDEN.title);  // 'wikibonsai'
console.log(DEFAULT_LINT.indent_size);  // 2
```

## Config Structure

```toml
[garden]
title = "wikibonsai"
root = "i.bonsai"
attrs = "caml"

[lint]
indent_kind = "space"
indent_size = 2
mkdn_bullet = true
wikilink = true

[doc]

  [doc.kind.doc]
  path = "/"
  color = "#31AF31"

  [doc.kind.zombie]
  emoji = "🧟"
  color = "#00000000"

  [doc.kind.template]
  emoji = "🧩"
  color = "#F8F0E3"
```

## License

GPL-3.0
