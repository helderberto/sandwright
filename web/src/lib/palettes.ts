import { CATPPUCCIN } from './palettes/catppuccin';
import { DRACULA } from './palettes/dracula';
import { GRAPHITE } from './palettes/graphite';
import { GRUVBOX } from './palettes/gruvbox';
import { HIGH_CONTRAST } from './palettes/high-contrast';
import { GROVE_PALETTES } from './palettes/grove';
import { NORD } from './palettes/nord';
import { ROSE_PINE } from './palettes/rose-pine';
import { SOLARIZED } from './palettes/solarized';
import { TOKYO_NIGHT } from './palettes/tokyo-night';
import { PALETTE_TOKENS } from './palettes/types';
import type { Palette, PaletteId, PaletteToken, Swatch } from './palettes/types';
import { SAND } from './palettes/sand';

export type { Palette, PaletteId, PaletteToken, PaletteTokens, Swatch } from './palettes/types';

const SWATCH_ROLES: readonly PaletteToken[] = [
  'background',
  'surface',
  'primary-fill',
  'foreground',
];

export const PALETTE_STORAGE_KEY = 'sandwright:palette';
export const DEFAULT_PALETTE: PaletteId = 'sand';
export const PALETTES: readonly Palette[] = [
  SAND,
  GRAPHITE,
  HIGH_CONTRAST,
  NORD,
  CATPPUCCIN,
  SOLARIZED,
  GRUVBOX,
  ROSE_PINE,
  TOKYO_NIGHT,
  DRACULA,
  ...GROVE_PALETTES,
];

const paletteById = (id: PaletteId): Palette =>
  PALETTES.find((palette) => palette.id === id) ?? SAND;

// Palette ids this dashboard used to ship, and the palette that replaced each.
const RETIRED_PALETTES: Readonly<Record<string, PaletteId>> = { perimeter: 'sand' };

export const findPalette = (value: string | null): PaletteId | null =>
  PALETTES.find((palette) => palette.id === value)?.id ?? RETIRED_PALETTES[value ?? ''] ?? null;

export const parsePalette = (value: string | null): PaletteId =>
  findPalette(value) ?? DEFAULT_PALETTE;

export const paletteSwatch = (id: PaletteId): readonly Swatch[] => {
  const { light } = paletteById(id);
  return SWATCH_ROLES.map((role) => ({ role, colour: light[role] }));
};

const paletteRule = (palette: Palette): string => {
  const declarations = PALETTE_TOKENS.map(
    (token) => `  --${token}: light-dark(${palette.light[token]}, ${palette.dark[token]});`,
  );
  return [`:root[data-palette="${palette.id}"] {`, ...declarations, '}'].join('\n');
};

export const paletteCss = (id?: PaletteId): string =>
  PALETTES.filter((palette) => id === undefined || palette.id === id)
    .map(paletteRule)
    .join('\n');

export const pinnedMode = (id: PaletteId): 'light' | 'dark' | null =>
  paletteById(id).pinned ?? null;
