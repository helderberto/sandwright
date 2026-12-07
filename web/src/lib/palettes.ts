import { GRAPHITE } from './palettes/graphite';
import { HIGH_CONTRAST } from './palettes/high-contrast';
import { PALETTE_TOKENS } from './palettes/types';
import type { Palette, PaletteId } from './palettes/types';
import { WORKSHOP } from './palettes/workshop';

export type { Palette, PaletteId, PaletteTokens } from './palettes/types';

export const PALETTE_STORAGE_KEY = 'sandwright:palette';
export const DEFAULT_PALETTE: PaletteId = 'workshop';
export const PALETTES: readonly Palette[] = [WORKSHOP, GRAPHITE, HIGH_CONTRAST];

const paletteById = (id: PaletteId): Palette =>
  PALETTES.find((palette) => palette.id === id) ?? WORKSHOP;

export const parsePalette = (value: string | null): PaletteId =>
  PALETTES.find((palette) => palette.id === value)?.id ?? DEFAULT_PALETTE;

export const paletteSwatch = (id: PaletteId): readonly string[] => {
  const { light } = paletteById(id);
  return [light.background, light.surface, light.primary, light.foreground];
};

const paletteRule = (palette: Palette): string => {
  const declarations = PALETTE_TOKENS.map(
    (token) => `  --${token}: light-dark(${palette.light[token]}, ${palette.dark[token]});`,
  );
  return [`:root[data-palette="${palette.id}"] {`, ...declarations, '}'].join('\n');
};

export const paletteCss = (): string => PALETTES.map(paletteRule).join('\n');
