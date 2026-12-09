import { anchorsOf } from './anchors.ts';

describe('anchorsOf', () => {
  it('lists the folders between a writable root and each protected path, shallowest first', () => {
    expect(
      anchorsOf({
        roots: ['/w/a', '/r/.git/worktrees/a'],
        protectedPaths: ['/r/.git/worktrees/a/x/y/HEAD', '/w/a/.git'],
      }),
    ).toEqual(['/r/.git/worktrees/a/x', '/r/.git/worktrees/a/x/y']);
  });

  it('refuses a protected path outside every writable root', () => {
    expect(() => anchorsOf({ roots: ['/w'], protectedPaths: ['/elsewhere/HEAD'] })).toThrow(
      '/elsewhere/HEAD is protected but lies in no writable path',
    );
  });
});
