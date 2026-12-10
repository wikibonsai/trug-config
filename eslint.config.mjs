import base from '@wikibonsai/soil-kit/eslint';

export default [
  ...base,
  { ignores: ['dist/', 'coverage/', 'node_modules/', 'releases/'] },
  // a config object is data, so a field editor takes it last
  { rules: { 'wb/edit-param-order': ['warn', { dataTypes: ['ConfigObj'] }] } },
];
