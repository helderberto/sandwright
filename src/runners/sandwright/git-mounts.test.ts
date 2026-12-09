import { gitMounts } from './git-mounts.ts';

const mounts = (branch: string) =>
  gitMounts({
    worktree: '/r/.sandcastle/worktrees/b',
    commonDir: '/r/.git',
    gitDir: '/r/.git/worktrees/b',
    branch,
  });

describe('gitMounts', () => {
  it('shows the whole git folder read-only', () => {
    expect(mounts('sandwright/b').readOnly).toEqual(['/r/.git']);
  });

  it("lets git write only objects, the branch's ref and reflog folders, and its own worktree folder", () => {
    expect(mounts('sandwright/b').writable).toEqual([
      '/r/.git/objects',
      '/r/.git/refs/heads/sandwright',
      '/r/.git/logs/refs/heads/sandwright',
      '/r/.git/worktrees/b',
    ]);
  });

  it('keeps the other branches out of reach, so main stays put', () => {
    const writable = mounts('sandwright/b').writable;

    expect(writable).not.toContain('/r/.git/refs');
    expect(writable).not.toContain('/r/.git/refs/heads');
  });

  it('writes the heads folder itself for a branch with no slash', () => {
    expect(mounts('fix').writable).toContain('/r/.git/refs/heads');
  });

  it('protects the .git pointer and the worktree folder control files', () => {
    expect(mounts('sandwright/b').protectedPaths).toEqual([
      '/r/.sandcastle/worktrees/b/.git',
      '/r/.git/worktrees/b/HEAD',
      '/r/.git/worktrees/b/commondir',
      '/r/.git/worktrees/b/gitdir',
      '/r/.git/worktrees/b/config.worktree',
    ]);
  });
});
