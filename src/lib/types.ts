export interface GardenConfig {
  title?: string;
  root?: string;
  attrs?: 'caml' | 'yaml';
  include?: string[];
  exclude?: string[];
}

export interface DocKindConfig {
  path?: string;
  color?: string;
  emoji?: string;
}

export interface DocConfig {
  kind?: {
    [key: string]: DocKindConfig;
  };
}

export interface LintConfig {
  indent_kind?: 'space' | 'tab';
  indent_size?: number;
  mkdn_bullet?: boolean;
  wikilink?: boolean;
}

export interface RigConfig {
  garden?: GardenConfig;
  doc?: DocConfig;
  lint?: LintConfig;
  [key: string]: any;
}
