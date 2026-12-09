import { DASHBOARD_THEMES } from '#/config';
import { DEFAULT_PALETTE, PALETTES, paletteCss, paletteSwatch, parsePalette } from './palettes';

const workshop = PALETTES.find((palette) => palette.id === 'workshop');
const tokens = Object.keys(workshop?.light ?? {}).toSorted();

describe('PALETTES', () => {
  it('lists Workshop, Graphite, High contrast, then the editor palettes', () => {
    expect(PALETTES.map((palette) => palette.name)).toEqual([
      'Workshop',
      'Graphite',
      'High contrast',
      'Nord',
      'Catppuccin',
      'Solarized',
      'Gruvbox',
      'Rosé Pine',
      'Tokyo Night',
      'Dracula',
    ]);
  });

  it("matches the machine config's list of theme ids", () => {
    expect(PALETTES.map((palette) => palette.id)).toEqual([...DASHBOARD_THEMES]);
  });

  it('defines the Workshop tokens', () => {
    expect(tokens).toContain('background');
    expect(tokens).toContain('status-failed');
  });

  it.each(PALETTES)('$name defines every Workshop token in light and dark', (palette) => {
    expect(Object.keys(palette.light).toSorted()).toEqual(tokens);
    expect(Object.keys(palette.dark).toSorted()).toEqual(tokens);
  });
});

describe('parsePalette', () => {
  it('reads a known palette', () => {
    expect(parsePalette('graphite')).toBe('graphite');
    expect(parsePalette('workshop')).toBe('workshop');
    expect(parsePalette('high-contrast')).toBe('high-contrast');
    expect(parsePalette('nord')).toBe('nord');
    expect(parsePalette('catppuccin')).toBe('catppuccin');
    expect(parsePalette('solarized')).toBe('solarized');
    expect(parsePalette('gruvbox')).toBe('gruvbox');
    expect(parsePalette('rose-pine')).toBe('rose-pine');
    expect(parsePalette('tokyo-night')).toBe('tokyo-night');
    expect(parsePalette('dracula')).toBe('dracula');
  });

  it('falls back to Workshop for unknown, empty or missing values', () => {
    expect(DEFAULT_PALETTE).toBe('workshop');
    expect(parsePalette('sepia')).toBe('workshop');
    expect(parsePalette('')).toBe('workshop');
    expect(parsePalette(null)).toBe('workshop');
  });
});

describe('paletteSwatch', () => {
  it('shows a palette by its ground, surface, accent and text', () => {
    expect(paletteSwatch('workshop')).toEqual([
      { role: 'background', colour: '#f4eee6' },
      { role: 'surface', colour: '#fbf8f3' },
      { role: 'primary', colour: '#a84f2b' },
      { role: 'foreground', colour: '#1e1a17' },
    ]);
  });
});

describe('paletteCss', () => {
  it('selects each palette by the root attribute, with light and dark values', () => {
    const css = paletteCss();
    expect(css).toContain(':root[data-palette="graphite"]');
    expect(css).toContain('--background: light-dark(#f4eee6, #1e1a17);');
  });
});
