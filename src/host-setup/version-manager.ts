import { delimiter, join } from 'node:path';
import type { ToolchainAccess } from '#/shared';

const ASDF = { dataDirKey: 'ASDF_DATA_DIR', defaultDir: '.asdf', shims: 'shims' } as const;

// Shims find their installs under $HOME, which the sandbox replaces with a private one.
export const versionManagerAccess = ({
  env,
  home,
}: {
  env: Readonly<Record<string, string | undefined>>;
  home: string;
}): ToolchainAccess => {
  const dataDir = env[ASDF.dataDirKey] || join(home, ASDF.defaultDir);
  const onPath = (env.PATH ?? '').split(delimiter).includes(join(dataDir, ASDF.shims));
  if (!onPath) {
    return { env: {}, mounts: [] };
  }
  return { env: { [ASDF.dataDirKey]: dataDir }, mounts: [dataDir] };
};
