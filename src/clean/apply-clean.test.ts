import type { Exec } from '#/issues';
import { applyClean } from './apply-clean.ts';
import type { CleanPlan, WorktreeFact } from './types.ts';

const worktree = (name: string): WorktreeFact => ({
  path: `/home/me/app/.sandcastle/worktrees/${name}`,
  name,
  branch: null,
  registered: true,
  exists: true,
  locked: false,
  dirtyFiles: 0,
});

const plan: CleanPlan = {
  removeWorktrees: [
    { worktree: worktree('a'), force: false },
    { worktree: worktree('b'), force: true },
  ],
  pruneWorktrees: [worktree('gone')],
  keptWorktrees: [],
  branches: {
    defaultBranch: 'main',
    delete: [
      { name: 'sandwright/a', ahead: 0, mergedIntoHead: true },
      { name: 'sandwright/b', ahead: 0, mergedIntoHead: true },
    ],
    kept: [],
  },
};

describe('applyClean', () => {
  it('removes worktrees, prunes, then deletes branches with -d, in order', async () => {
    const git = vi.fn<Exec>(async () => '');

    const result = await applyClean({ plan, git });

    expect(git.mock.calls.map(([args]) => args.join(' '))).toEqual([
      'worktree remove /home/me/app/.sandcastle/worktrees/a',
      'worktree remove --force /home/me/app/.sandcastle/worktrees/b',
      'worktree prune',
      'branch -d sandwright/a',
      'branch -d sandwright/b',
    ]);
    expect(result).toEqual({ plan, applied: true, errors: [] });
  });

  it('goes on past a failed step, and keeps only what was done', async () => {
    const git = vi.fn<Exec>(async (args) => {
      if (args.includes('/home/me/app/.sandcastle/worktrees/a') || args.includes('sandwright/b')) {
        throw new Error(`git ${args[0]} ${args[1]} failed: fatal: nope`);
      }
      return '';
    });

    const result = await applyClean({ plan, git });

    expect(result.plan.removeWorktrees.map(({ worktree: { name } }) => name)).toEqual(['b']);
    expect(result.plan.branches?.delete.map(({ name }) => name)).toEqual(['sandwright/a']);
    expect(result.errors).toEqual([
      'git worktree remove failed: fatal: nope',
      'git branch -d failed: fatal: nope',
    ]);
  });

  it('runs no branch command without --branches', async () => {
    const git = vi.fn<Exec>(async () => '');

    await applyClean({ plan: { ...plan, branches: null }, git });

    expect(git).toHaveBeenCalledTimes(3);
  });
});
