import { join } from 'node:path';
import type { Stack, ToolchainAccess } from '#/shared';
import { toolchainPathRefusal } from './check-paths.ts';

const expand = ({ path, home }: { path: string; home: string }) =>
  path.startsWith('~/') ? join(home, path.slice(2)) : path;

// The host folders the stacks' toolchains live in, to mount read-only, and the env that points
// each version manager at its folder, as the box's own home is empty. A folder the host lacks
// or a path the rules refuse is left out.
export const stackToolchain = ({
  stacks,
  home,
  hostEnv,
  exists,
}: {
  stacks: readonly Stack[];
  home: string;
  hostEnv: Readonly<Record<string, string | undefined>>;
  exists: (path: string) => boolean;
}): ToolchainAccess => {
  const usable = (path: string) =>
    toolchainPathRefusal(path) === null && exists(expand({ path, home }));
  const managers = stacks.flatMap(({ toolchainEnv }) =>
    Object.entries(toolchainEnv).flatMap(([name, path]) => {
      const folder = hostEnv[name] || path;
      return usable(folder) && usable(path) ? [{ name, dir: expand({ path: folder, home }) }] : [];
    }),
  );
  const paths = stacks
    .flatMap(({ toolchainPaths }) => toolchainPaths)
    .filter(usable)
    .map((path) => expand({ path, home }));
  return {
    mounts: [...new Set([...paths, ...managers.map(({ dir }) => dir)])],
    env: Object.fromEntries(managers.map(({ name, dir }) => [name, dir])),
  };
};
