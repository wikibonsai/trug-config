// `rollup.config.js` adapted from the following sources
// https://hackernoon.com/building-and-publishing-a-module-with-typescript-and-rollup-js-faa778c85396
// https://github.com/alexjoverm/typescript-library-starter/blob/master/rollup.config.ts
// https://github.com/landakram/micromark-extension-wiki-link/blob/master/rollup.config.js

// package.json
// todo: upgrade rollup; use esm
// import pkg from './package.json' assert { type: 'json' };
import pkg from './package.json';

// rollup plugins
import { readFileSync } from 'fs';
import ts from 'rollup-plugin-ts';
import commonjs from '@rollup/plugin-commonjs';
import { babel } from '@rollup/plugin-babel';

// plugin: import .toml files as raw strings (build-time inlining)
function tomlRawPlugin() {
  return {
    name: 'toml-raw',
    transform(code, id) {
      if (!id.endsWith('.toml')) return null;
      const content = readFileSync(id, 'utf8');
      return {
        code: `export default ${JSON.stringify(content)};`,
        map: null,
      };
    }
  };
}


// configuration shared by esm / cjs / es
const shared = {
  // dependencies will be installed by the consumer,
  // so tell rollup not to bundle them with the package
  external: [
    ...Object.keys(pkg.dependencies || {}),
    ...Object.keys(pkg.peerDependencies || {}),
    ...Object.keys(pkg.devDependencies || {}),
    'fs', 'path', 'url',
  ],
};

// babel plugin
const babelPlugin = babel({
  babelHelpers: 'runtime',
  exclude: ['node_modules/**']
});

// plugin: inject __dirname polyfill for ESM output
function esmDirnamePlugin() {
  return {
    name: 'esm-dirname',
    renderChunk(code, chunk, options) {
      if (options.format !== 'es') return null;
      // Add import for fileURLToPath and define __dirname
      const importLine = "import { fileURLToPath as __esm_fileURLToPath } from 'url';";
      const dirnameLine = 'const __dirname = path.dirname(__esm_fileURLToPath(import.meta.url));';
      // Find end of import block (last line starting with 'import ')
      const lines = code.split('\n');
      let lastImportIdx = -1;
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].startsWith('import ')) lastImportIdx = i;
      }
      if (lastImportIdx >= 0) {
        // Insert dirname definition after last import, import at position 0
        lines.splice(lastImportIdx + 1, 0, '', dirnameLine);
        lines.splice(0, 0, importLine);
      }
      return lines.join('\n');
    }
  };
}

// browser-safe entry (no fs dependency)
const browser = {
  ...shared,
  input: './src/index.ts',
  output: [
    {
      file: pkg.main,
      format: 'cjs',
      sourcemap: true,
      banner: `// ${pkg.name} v${pkg.version} - ${pkg.repository.url}`,
    },{
      file: pkg.module,
      format: 'es',
      sourcemap: true,
      banner: `// ${pkg.name} v${pkg.version} - ${pkg.repository.url}`,
    }
  ],
  plugins: [
    tomlRawPlugin(),
    ts({transpiler: 'babel'}),
    commonjs(),
    babelPlugin,
    // no esmDirnamePlugin — browser entry has no __dirname usage
  ]
};

// node entry (includes loadConfig which requires fs)
const node = {
  ...shared,
  input: './src/node.ts',
  output: [
    {
      file: './dist/node.cjs.js',
      format: 'cjs',
      sourcemap: true,
      banner: `// ${pkg.name} v${pkg.version} - ${pkg.repository.url}`,
    },{
      file: './dist/node.esm.mjs',
      format: 'es',
      sourcemap: true,
      banner: `// ${pkg.name} v${pkg.version} - ${pkg.repository.url}`,
    }
  ],
  plugins: [
    tomlRawPlugin(),
    ts({transpiler: 'babel'}),
    commonjs(),
    babelPlugin,
    esmDirnamePlugin()
  ]
};

export default [browser, node];
