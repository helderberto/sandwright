import { runRecord } from '#/test-support';

import { stuckChains } from './stuck-chains.ts';

const stuck = (number: number, error: string) =>
  runRecord({
    id: `run-${number}`,
    status: 'incomplete',
    issue: { number, title: 'T' },
    prUrl: `https://github.com/me/app/pull/${number}`,
    error,
  });

describe('stuckChains', () => {
  it('names a blocked issue waiting on a blocker whose pull request conflicts', () => {
    const chains = stuckChains({
      blocked: [{ number: 12, blockers: [9] }],
      records: [stuck(9, 'Not merged: origin/main moved, and the branch conflicts with it')],
    });

    expect(chains).toEqual([
      {
        issue: 12,
        blocker: 9,
        reason: 'conflicts with main',
        text: '#12 waits on #9, stuck: conflicts with main',
      },
    ]);
  });

  it('skips a blocker that needs no attention, and a resolved one', () => {
    const chains = stuckChains({
      blocked: [{ number: 12, blockers: [9, 8] }],
      records: [
        runRecord({ id: 'run-9', status: 'running', issue: { number: 9, title: 'T' } }),
        { ...stuck(8, 'Not merged: x'), resolvedAt: '2026-12-05T11:00:00.000Z' },
      ],
    });

    expect(chains).toEqual([]);
  });

  it('sorts the blocker with the most issues behind it first', () => {
    const chains = stuckChains({
      blocked: [
        { number: 12, blockers: [9] },
        { number: 13, blockers: [7] },
        { number: 14, blockers: [7] },
      ],
      records: [stuck(9, 'Not merged: a'), stuck(7, 'Not merged: b')],
    });

    expect(chains.map(({ blocker }) => blocker)).toEqual([7, 7, 9]);
  });
});
