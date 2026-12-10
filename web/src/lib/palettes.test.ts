import { DASHBOARD_THEMES } from '#/config';
import {
  DEFAULT_PALETTE,
  PALETTES,
  paletteCss,
  paletteSwatch,
  parsePalette,
  pinnedMode,
} from './palettes';

const sand = PALETTES.find((palette) => palette.id === 'sand');
const tokens = Object.keys(sand?.light ?? {}).toSorted();

describe('PALETTES', () => {
  it('lists Sand, Graphite, High contrast, the editor palettes, then grove themes by name', () => {
    const names = PALETTES.map((palette) => palette.name);
    expect(names.slice(0, 10)).toEqual([
      'Sand',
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
    const grove = names.slice(10);
    expect(grove).toEqual(grove.toSorted((a, b) => a.localeCompare(b)));
    expect(grove).toContain('Vesper');
  });

  it("matches the machine config's list of theme ids", () => {
    expect(PALETTES.map((palette) => palette.id)).toEqual([...DASHBOARD_THEMES]);
  });

  it('defines the Sand tokens', () => {
    expect(tokens).toContain('background');
    expect(tokens).toContain('status-failed');
  });

  it.each(PALETTES)('$name defines every Sand token in light and dark', (palette) => {
    expect(Object.keys(palette.light).toSorted()).toEqual(tokens);
    expect(Object.keys(palette.dark).toSorted()).toEqual(tokens);
  });
});

describe('parsePalette', () => {
  it('reads a known palette', () => {
    expect(parsePalette('graphite')).toBe('graphite');
    expect(parsePalette('sand')).toBe('sand');
    expect(parsePalette('high-contrast')).toBe('high-contrast');
    expect(parsePalette('nord')).toBe('nord');
    expect(parsePalette('catppuccin')).toBe('catppuccin');
    expect(parsePalette('solarized')).toBe('solarized');
    expect(parsePalette('gruvbox')).toBe('gruvbox');
    expect(parsePalette('rose-pine')).toBe('rose-pine');
    expect(parsePalette('tokyo-night')).toBe('tokyo-night');
    expect(parsePalette('dracula')).toBe('dracula');
    expect(parsePalette('vesper')).toBe('vesper');
  });

  it('reads the retired Perimeter palette as Sand', () => {
    expect(parsePalette('perimeter')).toBe('sand');
  });

  it('falls back to Sand for unknown, empty or missing values', () => {
    expect(DEFAULT_PALETTE).toBe('sand');
    expect(parsePalette('sepia')).toBe('sand');
    expect(parsePalette('')).toBe('sand');
    expect(parsePalette(null)).toBe('sand');
  });
});

describe('paletteSwatch', () => {
  it('shows a palette by its ground, surface, accent and text', () => {
    expect(paletteSwatch('sand')).toEqual([
      { role: 'background', colour: '#fbf9f3' },
      { role: 'surface', colour: '#f4f1e8' },
      { role: 'primary-fill', colour: '#e8c872' },
      { role: 'foreground', colour: '#14181d' },
    ]);
  });
});

describe('pinnedMode', () => {
  it('is the mode of a one-mode theme and null for a pair', () => {
    expect(pinnedMode('vesper')).toBe('dark');
    expect(pinnedMode('sand')).toBeNull();
    expect(pinnedMode('github')).toBeNull();
  });
});

describe('paletteCss', () => {
  it('can write the rule of one palette', () => {
    const css = paletteCss('nord');
    expect(css).toContain(':root[data-palette="nord"]');
    expect(css).not.toContain('graphite');
  });

  it('selects each palette by the root attribute, with light and dark values', () => {
    const css = paletteCss();
    expect(css).toContain(':root[data-palette="graphite"]');
    expect(css).toContain('--background: light-dark(#fbf9f3, #0f0e0b);');
  });
});
