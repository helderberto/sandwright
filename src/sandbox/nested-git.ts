import { readdirSync, realpathSync, statSync, type Dirent } from 'node:fs';
import { join, sep } from 'node:path';
import { warnOnce } from './warn-once.ts';

// Folders below a mount the scan looks in. A plugin clone sits one or two levels down.
export const NESTED_GIT_DEPTH = 5;

const GIT = '.git';

// A .git is a folder in a clone, and a file in a worktree or a submodule.
export interface NestedGit {
  readonly path: string;
  readonly directory: boolean;
}

interface Scan {
  readonly found: readonly NestedGit[];
  // A folder where the scan stopped with folders left below it.
  readonly cut: string | null;
}

const entriesOf = (dir: string) => {
  try {
    return readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
};

const isInside = ({ path, root }: { path: string; root: string }) =>
  path === root || path.startsWith(root.endsWith(sep) ? root : `${root}${sep}`);

// A symlinked .git is masked by what it points to: that is what the sandbox would read. A target
// that is gone or that leaves the mounts has nothing to mask, so it is skipped.
const symlinked = ({ path, roots }: { path: string; roots: readonly string[] }) => {
  try {
    const target = realpathSync(path);
    return roots.some((root) => isInside({ path: target, root }))
      ? [{ path: target, directory: statSync(target).isDirectory() }]
      : [];
  } catch {
    return [];
  }
};

const gitAt = ({
  dir,
  entry,
  roots,
}: {
  dir: string;
  entry: Dirent;
  roots: readonly string[];
}): readonly NestedGit[] => {
  const path = join(dir, entry.name);
  return entry.isSymbolicLink()
    ? symlinked({ path, roots })
    : [{ path, directory: entry.isDirectory() }];
};

// Never follows a symlinked folder: it could lead out of the mount. Stops at a .git, whose insides
// are masked with it.
const scan = ({
  dir,
  depth,
  roots,
}: {
  dir: string;
  depth: number;
  roots: readonly string[];
}): Scan => {
  const entries = entriesOf(dir);
  const here = entries
    .filter(({ name }) => name === GIT)
    .flatMap((entry) => gitAt({ dir, entry, roots }));
  const below = entries.filter((entry) => entry.isDirectory());
  if (entries.some(({ name }) => name === GIT)) {
    return { found: here, cut: null };
  }
  if (depth <= 1) {
    return { found: [], cut: below.length > 0 ? dir : null };
  }
  const scans = below.map(({ name }) => scan({ dir: join(dir, name), depth: depth - 1, roots }));
  return {
    found: scans.flatMap(({ found }) => found),
    cut: scans.find(({ cut }) => cut !== null)?.cut ?? null,
  };
};

const rootOf = (root: string) => {
  try {
    return realpathSync(root);
  } catch {
    return root;
  }
};

const warnCut = (cut: string) => {
  warnOnce({
    key: 'nested-git-depth',
    message: `the scan for nested .git folders stops ${NESTED_GIT_DEPTH} levels down, below ${cut}: a .git deeper than that is not masked`,
  });
};

// The .git folders and files inside the mounts, but for a mount's own top, which is refused.
// A mount shows its whole tree, so a plugin clone in a version manager's folder would show its
// repo's control files. The caller masks each one. The scan runs on every call, so a clone installed
// or removed since the last run is seen, and every path it returns exists.
export const nestedGit = ({
  roots,
  warn = warnCut,
}: {
  roots: readonly string[];
  warn?: (cut: string) => void;
}): readonly NestedGit[] => {
  const real = roots.map(rootOf);
  const scans = roots.flatMap((root) =>
    entriesOf(root)
      .filter((entry) => entry.isDirectory())
      .map(({ name }) => scan({ dir: join(root, name), depth: NESTED_GIT_DEPTH - 1, roots: real })),
  );
  const cut = scans.find((one) => one.cut !== null)?.cut ?? null;
  if (cut !== null) {
    warn(cut);
  }
  return scans.flatMap(({ found }) => found);
};
