import { anchorsOf } from './anchors.ts';

const bind = (flag: string, path: string) => [flag, path, path];

export const writeArgs = ({
  worktree,
  writable,
  protectedPaths,
}: {
  worktree: string;
  writable: readonly string[];
  protectedPaths: readonly string[];
}): readonly string[] => {
  const roots = [worktree, ...writable];
  // A mount can't be renamed aside, so each parent becomes one, and the host's folder stays put.
  const anchors = anchorsOf({ roots, protectedPaths });
  return [
    ...roots.flatMap((root) => bind('--bind', root)),
    ...anchors.flatMap((anchor) => bind('--bind', anchor)),
    ...protectedPaths.flatMap((path) => bind('--ro-bind', path)),
  ];
};
