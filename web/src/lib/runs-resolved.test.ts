import { makeRun } from '@/test-support/make-run';

import { attentionBreakdown, matchesTab, needsAttention, summarize, tabCounts } from './runs';

const resolved = makeRun({ status: 'failed', resolvedAt: '2026-01-10T11:00:00.000Z' });

describe('a resolved run', () => {
  it('needs no attention', () => {
    expect(needsAttention(resolved)).toBe(false);
  });

  it('is left out of the attention count and its breakdown', () => {
    const runs = [makeRun({ status: 'failed' }), resolved];

    expect(summarize(runs)).toMatchObject({ attention: 1 });
    expect(attentionBreakdown(runs)).toBe('1 failed');
  });

  it('is on the finished tab, off the attention tab', () => {
    expect(matchesTab(resolved, 'finished')).toBe(true);
    expect(matchesTab(resolved, 'attention')).toBe(false);
    expect(tabCounts([resolved])).toEqual({
      all: 1,
      running: 0,
      finished: 1,
      attention: 0,
      reviews: 0,
    });
  });
});
