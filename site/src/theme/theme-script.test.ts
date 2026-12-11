import { runInThisContext } from 'node:vm';
import { THEME_SCRIPT, isTheme, resolveTheme } from './theme-script';

describe('resolveTheme', () => {
  it('follows the OS for system', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
  });

  it('keeps an explicit choice', () => {
    expect(resolveTheme('light', true)).toBe('light');
  });
});

describe('isTheme', () => {
  it('accepts the three choices only', () => {
    expect(isTheme('dark')).toBe(true);
    expect(isTheme('sepia')).toBe(false);
  });
});

describe('THEME_SCRIPT', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
  });

  afterEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
    delete document.documentElement.dataset.choice;
  });

  it('applies a stored dark choice', () => {
    localStorage.setItem('sandwright-theme', 'dark');
    runInThisContext(THEME_SCRIPT);
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.documentElement.dataset.choice).toBe('dark');
  });

  it('falls back to system when nothing is stored', () => {
    runInThisContext(THEME_SCRIPT);
    expect(document.documentElement.dataset.choice).toBe('system');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});
