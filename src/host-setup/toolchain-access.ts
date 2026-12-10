import { realpathSync } from 'node:fs';
import { join } from 'node:path';
import type { Stack, ToolchainAccess } from '#/shared';
import { matchStacks, stackToolchain, toolRoots } from '#/stacks';
import { versionManagerAccess } from './version-manager.ts';

const realpathOrSelf = (path: string) => {
  try {
    return realpathSync(path);
  } catch {
    return path;
  }
};

// What the sandbox reads of the host's toolchains: asdf's folder, and for the stacks the repo's
// files show it uses, their listed folders and the install folders of the programs they need.
// A stack the repo doesn't use gets no mount.
export const toolchainAccess = ({
  stacks,
  files,
  home,
  env,
  exists,
  realpath = realpathOrSelf,
}: {
  stacks: readonly Stack[];
  files: readonly string[];
  home: string;
  env: Readonly<Record<string, string | undefined>>;
  exists: (path: string) => boolean;
  realpath?: (path: string) => string;
}): ToolchainAccess => {
  const asdf = versionManagerAccess({ env, home });
  const used = matchStacks({ stacks, files });
  const fromStacks = stackToolchain({ stacks: used, home, exists });
  const installs = toolRoots({
    stacks: used,
    path: env.PATH ?? '',
    home,
    isFile: exists,
    realpath,
    holdsGit: (dir) => exists(join(dir, '.git')),
  });
  return {
    mounts: [...new Set([...asdf.mounts, ...fromStacks.mounts, ...installs])],
    env: { ...fromStacks.env, ...asdf.env },
  };
};
