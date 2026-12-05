import { checkLeftoverWorktrees } from './check-leftover-worktrees.ts';

const input = { repo: '/home/me/app', runsDir: '/home/me/.local/state/sandwright/runs' };

describe('checkLeftoverWorktrees', () => {
  it('reports nothing when no worktree is left over', async () => {
    await expect(
      checkLeftoverWorktrees({ ...input, countLeftoverWorktrees: async () => 0 }),
    ).resolves.toEqual([]);
  });

  it('warns about leftover worktrees, pointing at sandwright clean', async () => {
    await expect(
      checkLeftoverWorktrees({ ...input, countLeftoverWorktrees: async () => 3 }),
    ).resolves.toEqual([
      {
        id: 'leftover-worktrees',
        label: 'Leftover worktrees',
        status: 'warn',
        detail: '3 under .sandcastle/worktrees/ not used by a running run',
        fix: 'sandwright clean',
      },
    ]);
  });

  it("reports nothing when it can't count", async () => {
    await expect(
      checkLeftoverWorktrees({
        ...input,
        countLeftoverWorktrees: async () => {
          throw new Error('git worktree list failed: fatal: not a git repository');
        },
      }),
    ).resolves.toEqual([]);
  });

  it('asks the count for this repo and its runs', async () => {
    const countLeftoverWorktrees = vi.fn(async () => 0);

    await checkLeftoverWorktrees({ ...input, countLeftoverWorktrees });

    expect(countLeftoverWorktrees).toHaveBeenCalledWith(input);
  });
});
