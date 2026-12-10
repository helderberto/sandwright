import { contrastRatio } from './contrast.ts';
import { TOKENS } from './tokens.ts';
import { convertTheme } from './convert.ts';
import type { GroveTheme } from './types.ts';

const dracula: GroveTheme = {
  source: 'https://spec.draculatheme.com',
  variant: 'dark',
  colours: {
    bg: '#282a36',
    panel: '#21222c',
    border: '#6272a4',
    selection: '#44475a',
    text: '#f8f8f2',
    muted: '#6272a4',
    accent: '#bd93f9',
    match: '#f1fa8c',
    live: '#50fa7b',
    stale: '#ffb86c',
    gone: '#6272a4',
    agent_gemini: '#ff79c6',
  },
};

const light: GroveTheme = {
  source: 'x',
  variant: 'light',
  colours: {
    ...dracula.colours,
    bg: '#ffffff',
    panel: '#f6f8fa',
    selection: '#e6eaef',
    text: '#1f2328',
    muted: '#9aa0a6',
    accent: '#e8c872',
    live: '#9be29b',
  },
};

describe.each([
  ['dark', dracula],
  ['light', light],
])('convertTheme, %s', (_name, theme) => {
  const { tokens, adjustments } = convertTheme(theme);

  it('defines every palette token', () => {
    expect(Object.keys(tokens).toSorted()).toEqual([...TOKENS].toSorted());
  });

  it('keeps text at 4.5:1 on the ground and the surface', () => {
    expect(contrastRatio(tokens.foreground ?? '', tokens.background ?? '')).toBeGreaterThanOrEqual(
      4.5,
    );
    expect(
      contrastRatio(tokens['muted-foreground'] ?? '', tokens.surface ?? ''),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it('gives every status its own colour at 4.5:1 on the surface', () => {
    const names = ['running', 'queued', 'done', 'incomplete', 'failed', 'stopped', 'interrupted'];
    const colours = names.map((name) => tokens[`status-${name}`] ?? '');
    expect(new Set(colours).size).toBe(names.length);
    colours.forEach((colour) => {
      expect(contrastRatio(colour, tokens.surface ?? '')).toBeGreaterThanOrEqual(4.5);
    });
  });

  it('says why it moved each colour', () => {
    adjustments.forEach((adjustment) => {
      expect(adjustment.why).not.toBe('');
      expect(adjustment.from).not.toBe(adjustment.to);
    });
  });
});

describe('convertTheme adjustments', () => {
  it('records the muted colour it lightened, as grove does', () => {
    const { adjustments } = convertTheme(dracula);
    expect(adjustments.find((entry) => entry.token === 'muted-foreground')?.from).toBe('#6272a4');
  });

  it('records a red it made for the failed status', () => {
    const { adjustments } = convertTheme(dracula);
    expect(adjustments.find((entry) => entry.token === 'status-failed')?.why).toMatch(/made/);
  });
});
