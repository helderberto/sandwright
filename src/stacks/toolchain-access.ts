import { join } from 'node:path';
import type { Stack, ToolchainAccess } from '#/shared';
import { toolchainPathRefusal } from './check-paths.ts';

const expand = ({ path, home }: { path: string; home: string }) =>
  path.startsWith('~/') ? join(home, path.slice(2)) : path;

// The host folders the stacks' toolchains live in, to mount read-only, and the env that points
// each version manager at its root, as the box's own home is empty. The root itself is never
// mounted: a manager installed as a git clone holds a .git, so its stack lists subfolders.
// A folder the host lacks or a path the rules refuse is left out.
export const stackToolchain = ({
  stacks,
  home,
  exists,
}: {
  stacks: readonly Stack[];
  home: string;
  exists: (path: string) => boolean;
}): ToolchainAccess => {
  const usable = (path: string) =>
    toolchainPathRefusal(path) === null && exists(expand({ path, home }));
  return {
    mounts: [
      ...new Set(
        stacks
          .flatMap(({ toolchainPaths }) => toolchainPaths)
          .filter(usable)
          .map((path) => expand({ path, home })),
      ),
    ],
    env: Object.fromEntries(
      stacks.flatMap(({ toolchainEnv }) =>
        Object.entries(toolchainEnv)
          .filter(([, root]) => usable(root))
          .map(([name, root]) => [name, expand({ path: root, home })]),
      ),
    ),
  };
};
