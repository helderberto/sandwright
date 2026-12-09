import { parseFailFirst, parseResume, parseUsage } from './parse-counts.ts';

describe('parse counts', () => {
  it('reads a resume, usage and fail-first result', () => {
    expect(parseResume({ count: 2, gapMs: 5, x: 1 })).toEqual({ count: 2, gapMs: 5 });
    expect(parseUsage({ inputTokens: 1, outputTokens: 2 })).toEqual({
      inputTokens: 1,
      outputTokens: 2,
    });
    expect(parseFailFirst({ failed: 1, total: 3 })).toEqual({ failed: 1, total: 3 });
  });

  it('reads anything malformed as none', () => {
    expect(parseResume({ count: 'x', gapMs: 5 })).toBeNull();
    expect(parseUsage(null)).toBeNull();
    expect(parseFailFirst([])).toBeNull();
  });
});
