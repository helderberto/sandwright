import { HEADINGS } from './projects-layout';

describe('projects layout', () => {
  it('names a heading for every column, the actions last', () => {
    expect(HEADINGS).toHaveLength(7);
    expect(HEADINGS.at(-1)).toBe('Actions');
  });
});
