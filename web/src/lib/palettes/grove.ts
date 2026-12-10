import data from './grove.json';
import type { Palette, PaletteTokens } from './types';

// fromEntries can't name its keys; the generated arrays hold exactly PALETTE_TOKENS in order.
const HEX = 6;

// fromEntries can't name its keys; the packed string holds one 6-digit colour per token, in order.
const tokensOf = (packed: string): PaletteTokens =>
  Object.fromEntries(
    data.tokens.map((token, index) => [token, `#${packed.slice(index * HEX, (index + 1) * HEX)}`]),
  ) as PaletteTokens;

// Written by `pnpm themes:build` from grove's theme files. The values sit in token order, as data.
export const GROVE_PALETTES: readonly Palette[] = data.palettes.map(
  ({ id, name, sources, light, dark }) => {
    const only = light === undefined ? dark : light;
    const lightTokens = tokensOf(light ?? only ?? '');
    const darkTokens = tokensOf(dark ?? only ?? '');
    const pinned = light === undefined ? 'dark' : dark === undefined ? 'light' : undefined;
    return {
      id,
      name,
      sources,
      light: lightTokens,
      dark: darkTokens,
      ...(pinned === undefined ? {} : { pinned }),
    };
  },
);
