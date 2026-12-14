import { runRecord as makeRun } from '#/test-support';

import { firstTry } from './first-try.ts';

const MERGE = { position: 1, size: 1, merge: true, budgetEndsAt: null, budget: null };
const pass = { number: 1 } as never;

describe('firstTry', () => {
  it('counts merged runs and those that merged within one pass', () => {
    const runs = [
      makeRun({ id: 'a', status: 'done', batch: MERGE, passes: [pass] }),
      makeRun({ id: 'b', status: 'done', batch: MERGE, passes: [pass, pass] }),
      makeRun({ id: 'c', status: 'done', batch: { ...MERGE, merge: false }, passes: [] }),
      makeRun({ id: 'd', status: 'failed', batch: MERGE, passes: [] }),
    ];

    expect(firstTry(runs)).toEqual({ merged: 2, firstTry: 1 });
  });

  it('leaves a reverted run out', () => {
    const revert = {
      url: 'https://github.com/a/b/pull/9',
      reason: 'red',
      at: '2026-01-01T00:00:00Z',
    };
    const runs = [
      makeRun({ id: 'a', status: 'done', batch: MERGE, passes: [pass] }),
      makeRun({ id: 'b', status: 'done', batch: MERGE, passes: [pass], revert }),
    ];

    expect(firstTry(runs)).toEqual({ merged: 1, firstTry: 1 });
  });

  it('counts nothing without runs', () => {
    expect(firstTry([])).toEqual({ merged: 0, firstTry: 0 });
  });
});
