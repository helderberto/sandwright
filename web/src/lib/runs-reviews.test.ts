import { makeRun } from '@/test-support/make-run';

import { filterRuns, tabCounts } from './runs';

describe('the Reviews tab', () => {
  it('lists every reviewed run, and counts the reviews in progress', () => {
    const at = '2026-01-10T10:05:00.000Z';
    const review = { round: 1, at, verdict: 'approve' as const, findings: [] };
    const runs = [
      makeRun({ status: 'running', phase: 'reviewing' }),
      makeRun({ reviews: [review] }),
      makeRun(),
    ];

    expect(tabCounts(runs).reviews).toBe(1);
    expect(filterRuns(runs, { tab: 'reviews', query: '' })).toHaveLength(2);
  });
});
