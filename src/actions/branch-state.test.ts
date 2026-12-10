import { fakeExec } from '#/test-support';
import { branchState } from './branch-state.ts';

const branch = 'sandwright/fix-login-20261205-0930';
const exists = { [`rev-parse --verify -q refs/heads/${branch}`]: 'abc123\n' };
const list = (blocks: readonly string[]) => ({ 'worktree list --porcelain': blocks.join('\n\n') });
const main = 'worktree /home/me/app\nHEAD 111\nbranch refs/heads/main';
const leftover = `worktree /home/me/app/.sandcastle/worktrees/sandwright-fix-login-20261205-0930\nHEAD 222\nbranch refs/heads/${branch}`;

describe('branchState', () => {
  it('finds a branch no worktree has checked out', async () => {
    const git = fakeExec({ ...exists, ...list([main]) });

    expect(await branchState({ git, branch })).toEqual({ exists: true, worktree: null });
  });

  it('finds the leftover worktree a stopped run kept under the older .sandcastle/worktrees/', async () => {
    const git = fakeExec({ ...exists, ...list([main, leftover]) });

    expect(await branchState({ git, branch })).toEqual({
      exists: true,
      worktree: {
        path: '/home/me/app/.sandcastle/worktrees/sandwright-fix-login-20261205-0930',
        leftover: true,
      },
    });
  });

  it('finds the leftover worktree a stopped run kept under .sandwright/worktrees/', async () => {
    const git = fakeExec({
      ...exists,
      ...list([main, leftover.replace('.sandcastle', '.sandwright')]),
    });

    expect(await branchState({ git, branch })).toEqual({
      exists: true,
      worktree: {
        path: '/home/me/app/.sandwright/worktrees/sandwright-fix-login-20261205-0930',
        leftover: true,
      },
    });
  });

  it('finds the branch checked out in the repo itself, which is no leftover', async () => {
    const git = fakeExec({
      ...exists,
      ...list([`worktree /home/me/app\nHEAD 111\nbranch refs/heads/${branch}`]),
    });

    expect(await branchState({ git, branch })).toEqual({
      exists: true,
      worktree: { path: '/home/me/app', leftover: false },
    });
  });

  it('finds a branch that is gone', async () => {
    const git = fakeExec(list([main]));

    expect(await branchState({ git, branch })).toEqual({ exists: false, worktree: null });
  });
});
