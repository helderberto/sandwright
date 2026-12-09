import { dirname, relative, sep } from 'node:path';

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

// The folders a protected path hides in. Each must stay put, or the path could be renamed aside.
export const anchorsOf = ({
  roots,
  protectedPaths,
}: {
  roots: readonly string[];
  protectedPaths: readonly string[];
}): readonly string[] =>
  [
    ...new Set(
      protectedPaths.flatMap((path) => parentsBelow({ root: rootOf({ roots, path }), path })),
    ),
  ].toSorted((a, b) => a.length - b.length);
