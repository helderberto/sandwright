import { contrastRatio } from '@/lib/contrast';

import data from './grove.json';
import { GROVE_PALETTES } from './grove';
import { PALETTE_TOKENS } from './types';

describe('GROVE_PALETTES', () => {
  it('lists the tokens in the order the palette type does', () => {
    expect(data.tokens).toEqual([...PALETTE_TOKENS]);
  });

  it('has the palettes the script made from grove', () => {
    expect(GROVE_PALETTES.length).toBeGreaterThanOrEqual(30);
  });

  it.each(GROVE_PALETTES)('$name defines every token in both modes', (palette) => {
    expect(Object.keys(palette.light).toSorted()).toEqual([...PALETTE_TOKENS].toSorted());
    expect(Object.keys(palette.dark).toSorted()).toEqual([...PALETTE_TOKENS].toSorted());
  });

  it('pairs light and dark themes of one family', () => {
    const github = GROVE_PALETTES.find((palette) => palette.id === 'github');
    expect(github?.pinned).toBeUndefined();
    expect(github?.light.background).not.toBe(github?.dark.background);
  });

  it('pins a theme that has one mode, in that mode for both', () => {
    const vesper = GROVE_PALETTES.find((palette) => palette.id === 'vesper');
    expect(vesper?.pinned).toBe('dark');
    expect(vesper?.light).toEqual(vesper?.dark);
    const owl = GROVE_PALETTES.find((palette) => palette.id === 'one');
    expect(owl?.pinned).toBeUndefined();
  });

  it('keeps each theme source', () => {
    GROVE_PALETTES.forEach((palette) => {
      expect(palette.sources?.[0]).toMatch(/^https:\/\//);
    });
  });

  it('keeps pinned light themes light', () => {
    GROVE_PALETTES.filter((palette) => palette.pinned === 'light').forEach((palette) => {
      expect(contrastRatio(palette.light.background, '#000000')).toBeGreaterThan(10);
    });
  });
});
