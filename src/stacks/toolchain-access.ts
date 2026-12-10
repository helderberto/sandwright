import { readdirSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import type { Stack, ToolchainAccess } from '#/shared';
import { toolchainPathRefusal } from './check-paths.ts';

const listOrNone = (dir: string) => {
  try {
    return readdirSync(dir);
  } catch {
    return [];
  }
};

// A * in the last name stands for any run of characters, such as /etc/java-* for each JDK's config.
const withGlob = ({ path, list }: { path: string; list: (dir: string) => readonly string[] }) => {
  if (!basename(path).includes('*')) {
    return [path];
  }
  const pattern = new RegExp(
    `^${basename(path)
      .split('*')
      .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
      .join('.*')}$`,
  );
  return list(dirname(path))
    .filter((name) => pattern.test(name))
    .map((name) => join(dirname(path), name));
};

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
  list = listOrNone,
}: {
  stacks: readonly Stack[];
  home: string;
  exists: (path: string) => boolean;
  list?: (dir: string) => readonly string[];
}): ToolchainAccess => {
  const usable = (path: string) =>
    toolchainPathRefusal(path) === null && exists(expand({ path, home }));
  return {
    mounts: [
      ...new Set(
        stacks
          .flatMap(({ toolchainPaths }) => toolchainPaths)
          .filter((path) => toolchainPathRefusal(path) === null)
          .flatMap((path) => withGlob({ path: expand({ path, home }), list }))
          .filter(exists),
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
