import { contrastRatio, overlay } from './contrast';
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

describe('overlay', () => {
  it('mixes a colour over a base at an opacity', () => {
    expect(overlay({ colour: '#000000', base: '#ffffff', opacity: 0.1 })).toBe('#e6e6e6');
    expect(overlay({ colour: '#ff0000', base: '#ffffff', opacity: 1 })).toBe('#ff0000');
  });
});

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

const SAND_MODES = PALETTES.filter((palette) => palette.id === 'sand').flatMap((palette) => [
  { name: 'light', tokens: palette.light },
  { name: 'dark', tokens: palette.dark },
]);

describe('Sand badges', () => {
  it.each(SAND_MODES)(
    'keeps every $name status at 4.5:1 on its badge tint, over the surface and a hovered row',
    ({ tokens }) => {
      const tinted = STATUSES.filter((status) => status !== 'running').flatMap((status) =>
        [tokens.surface, tokens.muted].map((base) => ({
          colour: tokens[`status-${status}`],
          tint: overlay({ colour: tokens[`status-${status}`], base, opacity: 0.1 }),
        })),
      );
      for (const { colour, tint } of tinted) {
        expect(contrastRatio(colour, tint)).toBeGreaterThanOrEqual(4.5);
      }
    },
  );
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

describe.each(MODES)('$name controls', ({ tokens }) => {
  it.each([
    ['muted text on the background', tokens['muted-foreground'], tokens.background],
    ['muted text on the surface', tokens['muted-foreground'], tokens.surface],
    ['muted text on muted', tokens['muted-foreground'], tokens.muted],
    ['text on accent', tokens['accent-foreground'], tokens.accent],
    ['primary button text', tokens['primary-foreground'], tokens.primary],
    ['primary fill text', tokens['primary-fill-foreground'], tokens['primary-fill']],
    ['destructive text on the surface', tokens.destructive, tokens.surface],
    ['popover text', tokens['popover-foreground'], tokens.popover],
    ['header text', tokens['shell-foreground'], tokens.shell],
    ['header muted text', tokens['shell-muted'], tokens.shell],
  ])('keeps %s at 4.5:1', (_name, foreground, background) => {
    expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps the focus ring at 3:1 on the background', () => {
    expect(contrastRatio(tokens.ring, tokens.background)).toBeGreaterThanOrEqual(3);
  });
});

describe('High contrast controls', () => {
  it.each(HIGH_CONTRAST_MODES)('keeps $name text and control colours at 7:1', ({ tokens }) => {
    const pairs = [
      [tokens['muted-foreground'], tokens.background],
      [tokens['muted-foreground'], tokens.muted],
      [tokens['accent-foreground'], tokens.accent],
      [tokens['primary-foreground'], tokens.primary],
      [tokens.destructive, tokens.surface],
      [tokens['shell-foreground'], tokens.shell],
      [tokens['shell-muted'], tokens.shell],
      ...STATUSES.map((status) => [tokens[`status-${status}`], tokens.surface]),
    ] as const;
    pairs.forEach(([foreground, background]) => {
      expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(7);
    });
  });
});

const hue = (hex: string): number => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
  const max = Math.max(r, g, b);
  const delta = max - Math.min(r, g, b);
  if (delta === 0) {
    return 0;
  }
  const sector =
    max === r ? ((g - b) / delta) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
  return (sector * 60 + 360) % 360;
};

describe('accent colour', () => {
  const OTHER_MODES = PALETTES.filter(
    (palette) => palette.id !== 'dracula' && palette.sources === undefined,
  ).flatMap((palette) => [
    { name: `${palette.name} light`, tokens: palette.light },
    { name: `${palette.name} dark`, tokens: palette.dark },
  ]);

  it.each(OTHER_MODES)('is not violet in $name', ({ tokens }) => {
    [tokens.primary, tokens.ring].forEach((accent) => {
      const degrees = hue(accent);
      expect(degrees < 255 || degrees > 290).toBe(true);
    });
  });
});
