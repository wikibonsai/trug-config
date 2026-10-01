// rollup 4 build. @rollup/plugin-typescript transpiles; declarations are emitted
// separately by `tsc -p tsconfig.build.json` (per-entry .d.ts + `types` fields),
// so the plugin runs with declaration off.

import { readFileSync } from 'node:fs';
import typescript from '@rollup/plugin-typescript';
import commonjs from '@rollup/plugin-commonjs';

const pkg = JSON.parse(readFileSync('./package.json', 'utf8'));

// dependencies are installed by the consumer, so rollup must not bundle them.
const external = [
  ...Object.keys(pkg.dependencies || {}),
  ...Object.keys(pkg.peerDependencies || {}),
  ...Object.keys(pkg.devDependencies || {}),
  'fs', 'path', 'url',
];

const banner = `// ${pkg.name} v${pkg.version} - ${pkg.repository.url}`;
const out = (file, format) => ({ file, format, sourcemap: true, banner });

// module: 'esnext' lets rollup own the bundling (tsconfig.base sets commonjs for tsc);
// declaration off because tsc owns .d.ts.
const ts = () => typescript({
  tsconfig: './tsconfig.json',
  compilerOptions: { module: 'esnext', declaration: false, declarationMap: false, outDir: undefined, sourceMap: true },
});

export default [
  // single entry: fs-free at import (default values are generated constants;
  // loadConfig defers its fs require to call time)
  {
    external,
    input: 'src/index.ts',
    output: [out(pkg.main, 'cjs'), out(pkg.module, 'es')],
    plugins: [ts(), commonjs()],
  },
];
