import type { Stack, ToolchainAccess } from '#/shared';
import { matchStacks, stackToolchain } from '#/stacks';
import { versionManagerAccess } from './version-manager.ts';

// What the sandbox reads of the host's toolchains: asdf's folder, and the folders of the stacks
// the repo's files show it uses. A stack the repo doesn't use gets no mount.
export const toolchainAccess = ({
  stacks,
  files,
  home,
  env,
  exists,
}: {
  stacks: readonly Stack[];
  files: readonly string[];
  home: string;
  env: Readonly<Record<string, string | undefined>>;
  exists: (path: string) => boolean;
}): ToolchainAccess => {
  const asdf = versionManagerAccess({ env, home });
  const fromStacks = stackToolchain({ stacks: matchStacks({ stacks, files }), home, exists });
  return {
    mounts: [...asdf.mounts, ...fromStacks.mounts],
    env: { ...fromStacks.env, ...asdf.env },
  };
};
