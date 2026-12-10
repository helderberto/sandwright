export type Mode = 'light' | 'dark';

export interface Colours {
  readonly ground: string;
  readonly ink: string;
  readonly accent: string;
  readonly muted: string;
  readonly line: string;
  readonly iron: string;
  readonly glow: string;
}

export const COLOURS: Readonly<Record<Mode, Colours>> = {
  light: {
    ground: '#FBF9F3',
    ink: '#14181D',
    accent: '#7A5A0E',
    muted: '#545C65',
    line: '#E0DBCC',
    iron: '#2B3138',
    glow: '#E8C87226',
  },
  dark: {
    ground: '#0F0E0B',
    ink: '#F1EDE4',
    accent: '#E8C872',
    muted: '#A8A194',
    line: '#2A2620',
    iron: '#7F8C99',
    glow: '#E8C87217',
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
    family: 'Geist',
    weight: '100 900',
    path: '@fontsource-variable/geist/files/geist-latin-wght-normal.woff2',
  },
  {
    family: 'Geist Mono',
    weight: '100 900',
    path: '@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2',
  },
] as const;

export const OUT_DIR = new URL('../../docs/assets/', import.meta.url);
export const LOGO_SIZES = [16, 32, 48, 64, 128, 256, 512, 1024] as const;
export const SMALL_MARK_MAX = 48;
