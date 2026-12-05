import { parseWorktreeList } from './parse-worktree-list.ts';

const PORCELAIN = [
  'worktree /home/me/app',
  'HEAD 1111111111111111111111111111111111111111',
  'branch refs/heads/main',
  '',
  'worktree /home/me/app/.sandcastle/worktrees/sandwright-a-20261205-1010',
  'HEAD 2222222222222222222222222222222222222222',
  'branch refs/heads/sandwright/a-20261205-1010',
  'locked',
  '',
  'worktree /home/me/app/.sandcastle/worktrees/gone',
  'HEAD 3333333333333333333333333333333333333333',
  'detached',
  'prunable gitdir file points to non-existent location',
  '',
].join('\n');

describe('parseWorktreeList', () => {
  it('reads each worktree: path, branch, and whether it is locked', () => {
    expect(parseWorktreeList(PORCELAIN)).toEqual([
      { path: '/home/me/app', branch: 'main', locked: false },
      {
        path: '/home/me/app/.sandcastle/worktrees/sandwright-a-20261205-1010',
        branch: 'sandwright/a-20261205-1010',
        locked: true,
      },
      { path: '/home/me/app/.sandcastle/worktrees/gone', branch: null, locked: false },
    ]);
  });

  it('reads a lock with a reason', () => {
    expect(parseWorktreeList('worktree /w\nlocked busy\n')).toEqual([
      { path: '/w', branch: null, locked: true },
    ]);
  });

  it('reads nothing from empty output', () => {
    expect(parseWorktreeList('')).toEqual([]);
  });
});
