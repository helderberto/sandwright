export type ThemePreference = 'system' | 'light' | 'dark';
export type Theme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'sandwright:theme';
export const THEME_PREFERENCES: readonly ThemePreference[] = ['system', 'light', 'dark'];

export const parsePreference = (value: string | null): ThemePreference =>
  THEME_PREFERENCES.find((preference) => preference === value) ?? 'system';

export const resolveTheme = (options: {
  readonly preference: ThemePreference;
  readonly systemDark: boolean;
  readonly pinned?: Theme | null;
}): Theme => {
  if (options.pinned) {
    return options.pinned;
  }
  if (options.preference === 'system') {
    return options.systemDark ? 'dark' : 'light';
  }
  return options.preference;
};

export const nextThemeClass = (theme: Theme): { readonly add: Theme; readonly remove: Theme } => ({
  add: theme,
  remove: theme === 'dark' ? 'light' : 'dark',
});

export const nextPreference = (preference: ThemePreference): ThemePreference =>
  THEME_PREFERENCES[(THEME_PREFERENCES.indexOf(preference) + 1) % THEME_PREFERENCES.length] ??
  'system';
