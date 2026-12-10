import { TOKENS } from './tokens.ts';
import { buildEntries } from './build.ts';
import type { GroveTheme, Mode } from './types.ts';

const theme = (variant: Mode, source: string): GroveTheme => ({
  source,
  variant,
  colours: {
    bg: variant === 'dark' ? '#101010' : '#ffffff',
    panel: variant === 'dark' ? '#181818' : '#f4f4f4',
    border: '#777777',
    selection: variant === 'dark' ? '#303030' : '#e0e0e0',
    text: variant === 'dark' ? '#eeeeee' : '#111111',
    muted: '#888888',
    accent: '#3366cc',
    match: '#ddcc44',
    live: '#44bb66',
    stale: '#ee9944',
  },
});

const themes = {
  nord: theme('dark', 'n'),
  'flexoki-light': theme('light', 'fl'),
  'flexoki-dark': theme('dark', 'fd'),
  vesper: theme('dark', 'v'),
  'light-owl': theme('light', 'lo'),
  'night-owl': theme('dark', 'no'),
  'github-dark-dimmed': theme('dark', 'gd'),
};

describe('buildEntries', () => {
  const entries = buildEntries(themes);

  it('skips the themes the dashboard already ships', () => {
    expect(entries.map((entry) => entry.id)).not.toContain('nord');
  });

  it('joins the halves of a family into one entry with both modes', () => {
    const flexoki = entries.find((entry) => entry.id === 'flexoki');
    expect(flexoki?.name).toBe('Flexoki');
    expect(flexoki?.light).toHaveLength(TOKENS.length);
    expect(flexoki?.dark).toHaveLength(TOKENS.length);
    expect(entries.map((entry) => entry.id)).not.toContain('flexoki-dark');
  });

  it('gives a single-variant theme only its own mode', () => {
    const vesper = entries.find((entry) => entry.id === 'vesper');
    expect(vesper?.name).toBe('Vesper');
    expect(vesper?.dark).toHaveLength(TOKENS.length);
    expect(vesper?.light).toBeUndefined();
    expect(entries.find((entry) => entry.id === 'github-dark-dimmed')?.name).toBe(
      'GitHub Dark Dimmed',
    );
  });

  it('sorts by name and tags each adjustment with its mode', () => {
    const names = entries.map((entry) => entry.name);
    expect(names).toEqual(names.toSorted((a, b) => a.localeCompare(b)));
    entries
      .flatMap((entry) => entry.adjustments)
      .forEach((adjustment) => {
        expect(['light', 'dark']).toContain(adjustment.mode);
      });
  });
});
