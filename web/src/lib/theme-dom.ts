import { DEFAULT_PALETTE, PALETTE_STORAGE_KEY, PALETTES, paletteCss } from './palettes';
import type { PaletteId } from './palettes';
import { nextThemeClass, parsePreference, THEME_STORAGE_KEY } from './theme';
import type { Theme, ThemePreference } from './theme';

export const DARK_QUERY = '(prefers-color-scheme: dark)';

export const readStoredPreference = (): ThemePreference => {
  try {
    return parsePreference(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return 'system';
  }
};

export const storePreference = (preference: ThemePreference): void => {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Storage can be off (private mode); the choice then lasts for this page only.
  }
};

export const systemPrefersDark = (): boolean => window.matchMedia(DARK_QUERY).matches;

export const applyTheme = (theme: Theme): void => {
  const { add, remove } = nextThemeClass(theme);
  document.documentElement.classList.remove(remove);
  document.documentElement.classList.add(add);
};

// The palette this device picked, or null while it hasn't.
export const readChosenPalette = (): PaletteId | null => {
  try {
    const stored = window.localStorage.getItem(PALETTE_STORAGE_KEY);
    return PALETTES.find((palette) => palette.id === stored)?.id ?? null;
  } catch {
    return null;
  }
};

export const readStoredPalette = (): PaletteId => readChosenPalette() ?? DEFAULT_PALETTE;

export const storePalette = (palette: PaletteId): void => {
  try {
    window.localStorage.setItem(PALETTE_STORAGE_KEY, palette);
  } catch {
    // Storage can be off (private mode); the choice then lasts for this page only.
  }
};

export const applyPalette = (palette: PaletteId): void => {
  document.documentElement.dataset.palette = palette;
};

export const prepareStoredPalette = (): void => {
  const style = document.createElement('style');
  style.textContent = paletteCss();
  document.head.append(style);
  applyPalette(readStoredPalette());
};
