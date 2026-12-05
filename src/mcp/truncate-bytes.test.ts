import { truncateBytes } from './truncate-bytes.ts';

describe('truncateBytes', () => {
  it('keeps text that fits', () => {
    expect(truncateBytes({ text: 'a\nb\n', maxBytes: 4 })).toEqual({
      text: 'a\nb\n',
      truncated: false,
      totalBytes: 4,
    });
  });

  it('cuts at the last whole line that fits', () => {
    expect(truncateBytes({ text: 'one\ntwo\nthree\n', maxBytes: 10 })).toEqual({
      text: 'one\ntwo\n',
      truncated: true,
      totalBytes: 14,
    });
  });

  it('counts bytes, not characters, and never leaves half a character', () => {
    const result = truncateBytes({ text: 'ééééé', maxBytes: 5 });

    expect(result).toEqual({ text: 'éé', truncated: true, totalBytes: 10 });
  });
});
