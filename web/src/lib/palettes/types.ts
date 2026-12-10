export const PALETTE_TOKENS = [
  'background',
  'foreground',
  'surface',
  'surface-foreground',
  'muted',
  'muted-foreground',
  'border',
  'input',
  'ring',
  'accent',
  'accent-foreground',
  'primary',
  'primary-foreground',
  'primary-fill',
  'primary-fill-foreground',
  'popover',
  'popover-foreground',
  'destructive',
  'graph',
  'shell',
  'shell-foreground',
  'shell-muted',
  'shell-border',
  'status-running',
  'status-running-dot',
  'status-queued',
  'status-done',
  'status-incomplete',
  'status-failed',
  'status-stopped',
  'status-interrupted',
] as const;

export type PaletteToken = (typeof PALETTE_TOKENS)[number];
export type PaletteTokens = Readonly<Record<PaletteToken, string>>;
export type PaletteId =
  | 'sand'
  | 'graphite'
  | 'high-contrast'
  | 'nord'
  | 'catppuccin'
  | 'solarized'
  | 'gruvbox'
  | 'rose-pine'
  | 'tokyo-night'
  | 'dracula';

export interface Palette {
  readonly id: PaletteId;
  readonly name: string;
  readonly light: PaletteTokens;
  readonly dark: PaletteTokens;
}

export interface Swatch {
  readonly role: PaletteToken;
  readonly colour: string;
}
