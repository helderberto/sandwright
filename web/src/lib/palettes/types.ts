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
export type PaletteId = string;

export interface Palette {
  readonly id: PaletteId;
  readonly name: string;
  readonly light: PaletteTokens;
  readonly dark: PaletteTokens;
  // A palette that has one mode only fixes the page to it.
  readonly pinned?: 'light' | 'dark';
  readonly sources?: readonly string[];
}

export interface Swatch {
  readonly role: PaletteToken;
  readonly colour: string;
}
