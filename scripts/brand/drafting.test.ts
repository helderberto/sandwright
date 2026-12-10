import { COLOURS } from './constants.ts';
import { draftingFrame } from './drafting.ts';

describe('draftingFrame', () => {
  const html = draftingFrame({ mode: 'dark', unit: 64, label: '1280 x 640' });

  it('draws four corner brackets in iron', () => {
    expect(html.match(/<i class="bracket"/g)).toHaveLength(4);
    expect(html).toContain(COLOURS.dark.iron);
  });

  it('draws a ruler along the top edge and a dimension tag', () => {
    expect(html).toContain('class="ruler"');
    expect(html).toContain('1280 x 640');
  });
});
