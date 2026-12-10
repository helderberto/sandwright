import { COLOURS } from './constants.ts';
import { adaptiveFaviconSvg, markSvg, tileSvg } from './mark.ts';

describe('markSvg', () => {
  it('draws the wall in ink and the agent in the accent', () => {
    const svg = markSvg({ mode: 'dark', size: 64 });
    expect(svg).toContain(`stroke="${COLOURS.dark.ink}"`);
    expect(svg).toContain(`fill="${COLOURS.dark.accent}"`);
    expect(svg).toContain('width="64"');
  });
});

describe('tileSvg', () => {
  it('puts the mark on the mode ground', () => {
    expect(tileSvg({ mode: 'light', size: 120, corner: 23 })).toContain(
      `fill="${COLOURS.light.ground}"`,
    );
  });

  it('thickens the mark for small sizes', () => {
    expect(tileSvg({ mode: 'light', size: 16, corner: 22, small: true })).toContain(
      'stroke-width="11"',
    );
    expect(tileSvg({ mode: 'light', size: 128, corner: 22 })).toContain('stroke-width="8"');
  });
});

describe('adaptiveFaviconSvg', () => {
  it('switches colours with the viewer scheme', () => {
    const svg = adaptiveFaviconSvg();
    expect(svg).toContain('prefers-color-scheme:dark');
    expect(svg).toContain(COLOURS.light.ground);
    expect(svg).toContain(COLOURS.dark.accent);
  });
});
