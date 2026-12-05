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
