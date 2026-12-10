export type Mode = 'light' | 'dark';

export interface Colours {
  readonly ground: string;
  readonly ink: string;
  readonly accent: string;
  readonly muted: string;
  readonly line: string;
  readonly glow: string;
}

export const COLOURS: Readonly<Record<Mode, Colours>> = {
  light: {
    ground: '#FFFFFF',
    ink: '#0A0A0A',
    accent: '#B8471C',
    muted: '#5F5F5F',
    line: '#E3E3E3',
    glow: '#FFB38A1a',
  },
  dark: {
    ground: '#0A0A0A',
    ink: '#EDEDED',
    accent: '#FFB38A',
    muted: '#A1A1A1',
    line: '#262626',
    glow: '#FFB38A1f',
  },
};

export const MODES: readonly Mode[] = ['light', 'dark'];

export const TAGLINE = ['Let agents loose.', 'Keep the walls.'] as const;
export const SUBLINE = 'Every run in its own sandbox, worktree and branch.';

export const FONT_FILES = [
  {
    family: 'Bricolage Grotesque',
    weight: '200 800',
    path: '@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2',
  },
  {
    family: 'Hanken Grotesk',
    weight: '100 900',
    path: '@fontsource-variable/hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2',
  },
  {
    family: 'Fragment Mono',
    weight: '400',
    path: '@fontsource/fragment-mono/files/fragment-mono-latin-400-normal.woff2',
  },
] as const;

export const OUT_DIR = new URL('../../docs/assets/', import.meta.url);
export const LOGO_SIZES = [16, 32, 48, 64, 128, 256, 512, 1024] as const;
export const SMALL_MARK_MAX = 48;
