import { makeRun } from '#/test-support';

import { openBranches } from './open-branches';

describe('openBranches', () => {
  it('lists each branch with finished commits once', () => {
    const runs = [
      makeRun({ status: 'failed', branch: 'a', commits: 1 }),
      makeRun({ status: 'done', branch: 'a', commits: 2 }),
    ];

    expect(openBranches(runs)).toEqual(['a']);
  });

  it('skips running, empty and resolved runs', () => {
    const runs = [
      makeRun({ status: 'running', branch: 'live', commits: 1 }),
      makeRun({ status: 'done', branch: 'empty', commits: 0 }),
      makeRun({
        status: 'done',
        branch: 'resolved',
        commits: 1,
        resolvedAt: '2026-01-01T00:00:00Z',
      }),
    ];

    expect(openBranches(runs)).toEqual([]);
  });
});
