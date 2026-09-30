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

// the node ES output references __dirname (defaults-node.ts locates the shipped
// default config.toml at runtime); ESM has no __dirname, so inject a polyfill.
function esmDirnamePlugin() {
  return {
    name: 'esm-dirname',
    renderChunk(code, chunk, options) {
      if (options.format !== 'es') return null;
      const importLine = "import { fileURLToPath as __esm_fileURLToPath } from 'url';";
      const dirnameLine = 'const __dirname = path.dirname(__esm_fileURLToPath(import.meta.url));';
      const lines = code.split('\n');
      let lastImportIdx = -1;
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].startsWith('import ')) lastImportIdx = i;
      }
      if (lastImportIdx >= 0) {
        lines.splice(lastImportIdx + 1, 0, '', dirnameLine);
        lines.splice(0, 0, importLine);
      }
      return lines.join('\n');
    },
  };
}

export default [
  // browser-safe entry (no fs dependency)
  {
    external,
    input: 'src/index.ts',
    output: [out(pkg.main, 'cjs'), out(pkg.module, 'es')],
    plugins: [ts(), commonjs()],
  },
  // node entry (loadConfig + fs-read default config values)
  {
    external,
    input: 'src/node.ts',
    output: [out('./dist/node.cjs.js', 'cjs'), out('./dist/node.esm.mjs', 'es')],
    plugins: [ts(), commonjs(), esmDirnamePlugin()],
  },
];
