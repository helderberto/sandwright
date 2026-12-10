import { DEFAULT_PALETTE, findPalette, PALETTE_STORAGE_KEY, paletteCss } from './palettes';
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
    return findPalette(window.localStorage.getItem(PALETTE_STORAGE_KEY));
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

const PALETTE_STYLE_ID = 'sandwright-palette';

// Only the chosen palette's rule is in the page, so dozens of palettes cost nothing to load.
export const applyPalette = (palette: PaletteId): void => {
  document.documentElement.dataset.palette = palette;
  const style =
    document.getElementById(PALETTE_STYLE_ID) ??
    document.head.appendChild(
      Object.assign(document.createElement('style'), { id: PALETTE_STYLE_ID }),
    );
  style.textContent = paletteCss(palette);
};

export const prepareStoredPalette = (): void => {
  applyPalette(readStoredPalette());
};
