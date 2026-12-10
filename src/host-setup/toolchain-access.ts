import type { Stack, ToolchainAccess } from '#/shared';
import { stackToolchain } from '#/stacks';
import { versionManagerAccess } from './version-manager.ts';

// What the sandbox reads of the host's toolchains: asdf's folder and each stack's own.
export const toolchainAccess = ({
  stacks,
  home,
  env,
  exists,
}: {
  stacks: readonly Stack[];
  home: string;
  env: Readonly<Record<string, string | undefined>>;
  exists: (path: string) => boolean;
}): ToolchainAccess => {
  const asdf = versionManagerAccess({ env, home });
  const fromStacks = stackToolchain({ stacks, home, hostEnv: env, exists });
  return {
    mounts: [...asdf.mounts, ...fromStacks.mounts],
    env: { ...fromStacks.env, ...asdf.env },
  };
};
