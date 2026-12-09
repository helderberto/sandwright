import { worktreeOf } from './worktree-of.ts';

describe('worktreeOf', () => {
  it('is where Sandcastle puts the branch, under the repo', () => {
    expect(worktreeOf({ repo: '/home/me/app', branch: 'sandwright/fix-login' })).toBe(
      '/home/me/app/.sandcastle/worktrees/sandwright-fix-login',
    );
  });
});
