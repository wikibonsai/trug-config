import type { GardenConfig, DocConfig, LintConfig } from './types';

export const DEFAULT_CONFIG_PATH: string = './config.toml';
export const DEFAULT_DOCTYPE_PATH: string = './t.doc.toml';

export const DEFAULT_GARDEN: GardenConfig = {
  title: 'wikibonsai',
  root: 'i.bonsai',
  attrs: 'caml',
};

export const DEFAULT_DOC: DocConfig = {
  kind: {
    doc: {
      path: '/',
      color: '#31AF31',
    },
    zombie: {
      emoji: '🧟',
      color: '#00000000',
    },
    template: {
      emoji: '🧩',
      color: '#F8F0E3',
    },
  },
};

export const DEFAULT_LINT: LintConfig = {
  indent_kind: 'space',
  indent_size: 2,
  mkdn_bullet: true,
  wikilink: true,
};
