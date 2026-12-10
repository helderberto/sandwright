import { runOf } from './run-of.ts';

const SHA = 'a'.repeat(40);

describe('runOf', () => {
  it('picks the dispatched run on the head commit', () => {
    const runs = [
      { databaseId: 1, headSha: 'b'.repeat(40), event: 'workflow_dispatch' },
      { databaseId: 2, headSha: SHA, event: 'push' },
      { databaseId: 3, headSha: SHA, event: 'workflow_dispatch' },
    ];

    expect(runOf({ runs, sha: SHA })).toBe(3);
  });

  it('picks the newest of several runs', () => {
    const runs = [
      { databaseId: 9, headSha: SHA, event: 'workflow_dispatch' },
      { databaseId: 7, headSha: SHA, event: 'workflow_dispatch' },
    ];

    expect(runOf({ runs, sha: SHA })).toBe(9);
  });

  it('returns null while no run has appeared', () => {
    expect(runOf({ runs: [], sha: SHA })).toBeNull();
  });
});
