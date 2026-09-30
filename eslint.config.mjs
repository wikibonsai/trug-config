import base from './eslint.config.base.mjs';

export default [
  ...base,
  { ignores: ['dist/', 'coverage/', 'node_modules/', 'releases/'] },
];
