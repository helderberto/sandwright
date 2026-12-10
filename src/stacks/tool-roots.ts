import { basename, delimiter, dirname, isAbsolute, join, relative } from 'node:path';
import type { Stack } from '#/shared';
import { toolchainPathRefusal } from './check-paths.ts';

// Folders the sandbox already binds.
const SYSTEM_ROOTS = ['/usr', '/bin', '/sbin', '/lib', '/lib32', '/lib64', '/etc'] as const;

const isSystem = (path: string) =>
  SYSTEM_ROOTS.some((root) => path === root || path.startsWith(`${root}/`));

interface Host {
  readonly isFile: (path: string) => boolean;
  readonly realpath: (path: string) => string;
  readonly holdsGit: (dir: string) => boolean;
}

const refused = ({
  dir,
  home,
  holdsGit,
}: { dir: string; home: string } & Pick<Host, 'holdsGit'>) => {
  const rel = relative(home, dir);
  if (rel === '') {
    return true;
  }
  const inHome = !rel.startsWith('..') && !isAbsolute(rel);
  return toolchainPathRefusal(inHome ? `~/${rel}` : dir) !== null || holdsGit(dir);
};

const rootOf = ({
  binary,
  home,
  host,
}: {
  binary: string;
  home: string;
  host: Host;
}): string | null => {
  const binDir = dirname(host.realpath(binary));
  const root = basename(binDir) === 'bin' ? dirname(binDir) : binDir;
  return (
    [root, binDir].find(
      (dir) => !isSystem(dir) && !refused({ dir, home, holdsGit: host.holdsGit }),
    ) ?? null
  );
};

// The install folders of the programs the stacks need, found the way a shell finds them: the first
// PATH folder that holds the program, then where its link leads. A runner image links /usr/bin/go
// into /opt/hostedtoolcache, a folder the sandbox would not otherwise bind. Folders in the system
// roots, the home's secrets, or holding a .git are left out, falling back to the program's own folder.
export const toolRoots = ({
  stacks,
  path,
  home,
  ...host
}: { stacks: readonly Stack[]; path: string; home: string } & Host): readonly string[] => {
  const folders = path.split(delimiter).filter((folder) => folder !== '');
  const roots = [...new Set(stacks.flatMap(({ requires }) => requires))].flatMap((program) => {
    const found = folders.map((folder) => join(folder, program)).find(host.isFile);
    const root = found === undefined ? null : rootOf({ binary: found, home, host });
    return root === null ? [] : [root];
  });
  return [...new Set(roots)];
};
