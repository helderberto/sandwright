import { makeRun } from '@/test-support/make-run';

import { filterByOrigin, isRunOrigin, originLabel } from './origins';

describe('originLabel', () => {
  it.each([
    ['issue', 'Issue'],
    ['brief', 'Brief'],
    ['pr', 'PR'],
    ['watch', 'Watch'],
    ['retry', 'Retry'],
    ['continue', 'Continue'],
    ['resume', 'Resume'],
  ] as const)('names %s as %s', (origin, label) => {
    expect(originLabel(origin)).toBe(label);
  });
});

describe('isRunOrigin', () => {
  it('accepts a known origin only', () => {
    expect(isRunOrigin('watch')).toBe(true);
    expect(isRunOrigin('cron')).toBe(false);
  });
});

describe('filterByOrigin', () => {
  const runs = [
    makeRun({ id: 'a', origin: 'watch' }),
    makeRun({ id: 'b', origin: 'retry' }),
    makeRun({ id: 'c', origin: null }),
  ];

  it('keeps every run without an origin chosen', () => {
    expect(filterByOrigin(runs, null)).toBe(runs);
  });

  it('keeps the runs of the origin chosen, never an old run without one', () => {
    expect(filterByOrigin(runs, 'retry').map(({ id }) => id)).toEqual(['b']);
  });
});
