import { DASHBOARD_THEMES } from '#/config';
import { DEFAULT_PALETTE, PALETTES, paletteCss, paletteSwatch, parsePalette } from './palettes';

const perimeter = PALETTES.find((palette) => palette.id === 'perimeter');
const tokens = Object.keys(perimeter?.light ?? {}).toSorted();

describe('PALETTES', () => {
  it('lists Perimeter, Graphite, High contrast, then the editor palettes', () => {
    expect(PALETTES.map((palette) => palette.name)).toEqual([
      'Perimeter',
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

  it('defines the Perimeter tokens', () => {
    expect(tokens).toContain('background');
    expect(tokens).toContain('status-failed');
  });

  it.each(PALETTES)('$name defines every Perimeter token in light and dark', (palette) => {
    expect(Object.keys(palette.light).toSorted()).toEqual(tokens);
    expect(Object.keys(palette.dark).toSorted()).toEqual(tokens);
  });
});

describe('parsePalette', () => {
  it('reads a known palette', () => {
    expect(parsePalette('graphite')).toBe('graphite');
    expect(parsePalette('perimeter')).toBe('perimeter');
    expect(parsePalette('high-contrast')).toBe('high-contrast');
    expect(parsePalette('nord')).toBe('nord');
    expect(parsePalette('catppuccin')).toBe('catppuccin');
    expect(parsePalette('solarized')).toBe('solarized');
    expect(parsePalette('gruvbox')).toBe('gruvbox');
    expect(parsePalette('rose-pine')).toBe('rose-pine');
    expect(parsePalette('tokyo-night')).toBe('tokyo-night');
    expect(parsePalette('dracula')).toBe('dracula');
  });

  it('falls back to Perimeter for unknown, empty or missing values', () => {
    expect(DEFAULT_PALETTE).toBe('perimeter');
    expect(parsePalette('sepia')).toBe('perimeter');
    expect(parsePalette('')).toBe('perimeter');
    expect(parsePalette(null)).toBe('perimeter');
  });
});

describe('paletteSwatch', () => {
  it('shows a palette by its ground, surface, accent and text', () => {
    expect(paletteSwatch('perimeter')).toEqual([
      { role: 'background', colour: '#ffffff' },
      { role: 'surface', colour: '#f7f7f7' },
      { role: 'primary', colour: '#b8471c' },
      { role: 'foreground', colour: '#0a0a0a' },
    ]);
  });
});

describe('paletteCss', () => {
  it('selects each palette by the root attribute, with light and dark values', () => {
    const css = paletteCss();
    expect(css).toContain(':root[data-palette="graphite"]');
    expect(css).toContain('--background: light-dark(#ffffff, #0a0a0a);');
  });
});
