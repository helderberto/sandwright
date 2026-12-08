import { STATUS_GLYPHS } from './glyphs.ts';

describe('STATUS_GLYPHS', () => {
  it('gives every status its own mark', () => {
    const marks = Object.values(STATUS_GLYPHS).map(({ mark }) => mark);

    expect(new Set(marks).size).toBe(marks.length);
  });
});
