import { runRecord } from '#/test-support';
import { parseRunRecord } from './parse-run-record.ts';

describe('parseRunRecord worktree', () => {
  it('keeps the path a record stored, wherever it was made', () => {
    const stored = '/home/me/app/.sandcastle/worktrees/old';

    expect(parseRunRecord(runRecord({ worktree: stored }))?.worktree).toBe(stored);
  });

  it('puts a record with no worktree where older versions kept it', () => {
    const bare = { ...runRecord(), worktree: undefined };

    expect(parseRunRecord(bare)?.worktree).toContain('/.sandcastle/worktrees/');
  });
});
