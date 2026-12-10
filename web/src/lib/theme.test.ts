import { nextPreference, nextThemeClass, parsePreference, resolveTheme } from './theme';

describe('parsePreference', () => {
  it('reads a stored preference', () => {
    expect(parsePreference('light')).toBe('light');
    expect(parsePreference('dark')).toBe('dark');
    expect(parsePreference('system')).toBe('system');
  });

  it('falls back to system for anything else', () => {
    expect(parsePreference(null)).toBe('system');
    expect(parsePreference('sepia')).toBe('system');
  });
});

describe('resolveTheme', () => {
  it('follows the system when the preference is system', () => {
    expect(resolveTheme({ preference: 'system', systemDark: true })).toBe('dark');
    expect(resolveTheme({ preference: 'system', systemDark: false })).toBe('light');
  });

  it('keeps an explicit preference whatever the system says', () => {
    expect(resolveTheme({ preference: 'light', systemDark: true })).toBe('light');
    expect(resolveTheme({ preference: 'dark', systemDark: false })).toBe('dark');
  });
});

describe('resolveTheme with a pinned mode', () => {
  it('uses the mode a one-mode palette pins, whatever the preference and system say', () => {
    expect(resolveTheme({ preference: 'light', systemDark: false, pinned: 'dark' })).toBe('dark');
    expect(resolveTheme({ preference: 'system', systemDark: true, pinned: 'light' })).toBe('light');
  });

  it('ignores a null pin', () => {
    expect(resolveTheme({ preference: 'light', systemDark: true, pinned: null })).toBe('light');
  });
});

describe('nextThemeClass', () => {
  it('names the class to add and the one to remove', () => {
    expect(nextThemeClass('dark')).toEqual({ add: 'dark', remove: 'light' });
    expect(nextThemeClass('light')).toEqual({ add: 'light', remove: 'dark' });
  });
});

describe('nextPreference', () => {
  it('cycles system, light, dark', () => {
    expect(nextPreference('system')).toBe('light');
    expect(nextPreference('light')).toBe('dark');
    expect(nextPreference('dark')).toBe('system');
  });
});
