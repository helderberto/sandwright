import type { Earlier } from '#/shared';
import { carriedEarlier } from './carried-earlier.ts';

const earlier: Earlier = {
  note: 'From the record.',
  ended: 'stopped',
  failedCheck: null,
  error: null,
};

describe('carriedEarlier', () => {
  it("prefers the note on the branch to the record's", () => {
    expect(carriedEarlier({ earlier, note: 'From the branch.' })).toEqual({
      ...earlier,
      note: 'From the branch.',
    });
  });

  it("keeps the record's note when the branch has none, as after a retry", () => {
    expect(carriedEarlier({ earlier, note: '\n' })).toEqual(earlier);
  });

  it('carries a note found on the branch of a run sandwright knows nothing of', () => {
    expect(carriedEarlier({ earlier: undefined, note: 'Next: the flag.' })).toEqual({
      note: 'Next: the flag.',
      ended: null,
      failedCheck: null,
      error: null,
    });
  });

  it('carries nothing for a first run on a fresh branch', () => {
    expect(carriedEarlier({ earlier: undefined, note: '' })).toBeUndefined();
  });
});
