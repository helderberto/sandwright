import { contrastRatio } from './contrast';
import { PALETTES } from './palettes';
import type { PaletteTokens } from './palettes';

const STATUSES = [
  'running',
  'queued',
  'done',
  'incomplete',
  'failed',
  'stopped',
  'interrupted',
] as const;

const dotOf = (tokens: PaletteTokens, status: (typeof STATUSES)[number]): string =>
  status === 'running' ? tokens['status-running-dot'] : tokens[`status-${status}`];

const MODES = PALETTES.flatMap((palette) => [
  { name: `${palette.name} light`, tokens: palette.light },
  { name: `${palette.name} dark`, tokens: palette.dark },
]);

describe('contrastRatio', () => {
  it('matches known WCAG pairs', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 2);
    expect(contrastRatio('#ffffff', '#ffffff')).toBeCloseTo(1, 2);
    expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
    expect(contrastRatio('#0000ff', '#ffffff')).toBeCloseTo(8.59, 2);
  });

  it('is the same either way round', () => {
    expect(contrastRatio('#ffffff', '#767676')).toBeCloseTo(contrastRatio('#767676', '#ffffff'));
  });
});

describe.each(MODES)('$name', ({ tokens }) => {
  it('keeps body text at 4.5:1 on the background and the surface', () => {
    expect(contrastRatio(tokens.foreground, tokens.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(tokens.foreground, tokens.surface)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(STATUSES)('keeps %s text at 4.5:1 and its dot at 3:1 on the surface', (status) => {
    expect(contrastRatio(tokens[`status-${status}`], tokens.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(dotOf(tokens, status), tokens.surface)).toBeGreaterThanOrEqual(3);
  });

  it('gives every status its own colour', () => {
    const colours = STATUSES.map((status) => tokens[`status-${status}`].toLowerCase());
    expect(new Set(colours).size).toBe(STATUSES.length);
  });
});

const HIGH_CONTRAST_MODES = PALETTES.filter((palette) => palette.id === 'high-contrast').flatMap(
  (palette) => [
    { name: 'light', tokens: palette.light },
    { name: 'dark', tokens: palette.dark },
  ],
);

describe('High contrast', () => {
  it('has a light and a dark mode', () => {
    expect(HIGH_CONTRAST_MODES).toHaveLength(2);
  });

  it.each(HIGH_CONTRAST_MODES)('keeps $name body text at 7:1', ({ tokens }) => {
    expect(contrastRatio(tokens.foreground, tokens.background)).toBeGreaterThanOrEqual(7);
    expect(contrastRatio(tokens.foreground, tokens.surface)).toBeGreaterThanOrEqual(7);
  });
});
