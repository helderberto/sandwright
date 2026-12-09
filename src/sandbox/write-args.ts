import { dirname, relative, sep } from 'node:path';

const bind = (flag: string, path: string) => [flag, path, path];

const isInside = ({ path, root }: { path: string; root: string }) => {
  const rel = relative(root, path);
  return rel !== '' && !rel.startsWith('..') && !rel.startsWith(sep);
};

// Folders between a writable root and a path, shallowest first, root and path left out.
const parentsBelow = ({ root, path }: { root: string; path: string }): readonly string[] => {
  const parent = dirname(path);
  return parent === root ? [] : [...parentsBelow({ root, path: parent }), parent];
};

const rootOf = ({ roots, path }: { roots: readonly string[]; path: string }) => {
  const root = roots.find((candidate) => isInside({ path, root: candidate }));
  if (root === undefined) {
    throw new Error(`${path} is protected but lies in no writable path`);
  }
  return root;
};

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
  const anchors = [
    ...new Set(
      protectedPaths.flatMap((path) => parentsBelow({ root: rootOf({ roots, path }), path })),
    ),
  ].toSorted((a, b) => a.length - b.length);
  return [
    ...roots.flatMap((root) => bind('--bind', root)),
    ...anchors.flatMap((anchor) => bind('--bind', anchor)),
    ...protectedPaths.flatMap((path) => bind('--ro-bind', path)),
  ];
};
