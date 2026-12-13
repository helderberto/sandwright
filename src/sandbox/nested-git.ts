import { readdirSync } from 'node:fs';
import { join } from 'node:path';

// Folders below a mount the scan looks in. A plugin clone sits one or two levels down.
export const NESTED_GIT_DEPTH = 5;

const GIT = '.git';

// A .git is a folder in a clone, and a file in a worktree or a submodule.
export interface NestedGit {
  readonly path: string;
  readonly directory: boolean;
}

const entriesOf = (dir: string) => {
  try {
    return readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
};

// Never follows a symlink: it could lead out of the mount. Stops at a .git, whose insides are masked with it.
const scan = ({ dir, depth }: { dir: string; depth: number }): readonly NestedGit[] => {
  const entries = entriesOf(dir);
  const here = entries
    .filter(({ name }) => name === GIT)
    .map((entry) => ({ path: join(dir, entry.name), directory: entry.isDirectory() }));
  if (here.length > 0 || depth <= 1) {
    return here;
  }
  return entries
    .filter((entry) => entry.isDirectory())
    .flatMap(({ name }) => scan({ dir: join(dir, name), depth: depth - 1 }));
};

// The .git folders and files inside the mounts, but for a mount's own top, which is refused.
// A mount shows its whole tree, so a plugin clone in a version manager's folder would show its
// repo's control files. The caller masks each one. The scan is cheap and cached by root.
export const nestedGit = ({
  roots,
  cache = new Map<string, readonly NestedGit[]>(),
}: {
  roots: readonly string[];
  cache?: Map<string, readonly NestedGit[]>;
}): readonly NestedGit[] =>
  roots.flatMap((root) => {
    const known = cache.get(root);
    if (known !== undefined) {
      return known;
    }
    const found = entriesOf(root)
      .filter((entry) => entry.isDirectory())
      .flatMap(({ name }) => scan({ dir: join(root, name), depth: NESTED_GIT_DEPTH - 1 }));
    cache.set(root, found);
    return found;
  });
