import { existsSync } from 'node:fs';
import { delimiter, join, sep } from 'node:path';
import type { ToolchainAccess } from '#/shared';

const ASDF = {
  dataDirKey: 'ASDF_DATA_DIR',
  defaultDir: '.asdf',
  shims: 'shims',
  installs: 'installs',
} as const;

interface VersionManagerInput {
  env: Readonly<Record<string, string | undefined>>;
  home: string;
}

// An asdf installed as a git clone holds a .git, which no mount may expose.
const CLONE_FOLDERS = ['bin', 'lib', 'libexec', 'installs', 'shims', 'plugins', 'downloads'];

const holdsGitDir = (dir: string) => existsSync(join(dir, '.git'));

const asdfOnPath = ({ env, home }: VersionManagerInput) => {
  const dataDir = env[ASDF.dataDirKey] || join(home, ASDF.defaultDir);
  const entries = (env.PATH ?? '').split(delimiter);
  return { dataDir, entries, onPath: entries.includes(join(dataDir, ASDF.shims)) };
};

// Shims find their installs under $HOME, which the sandbox replaces with a private one.
export const versionManagerAccess = ({
  holdsGit = holdsGitDir,
  ...input
}: VersionManagerInput & { holdsGit?: (dir: string) => boolean }): ToolchainAccess => {
  const { dataDir, onPath } = asdfOnPath(input);
  if (!onPath) {
    return { env: {}, mounts: [] };
  }
  return {
    env: { [ASDF.dataDirKey]: dataDir },
    mounts: holdsGit(dataDir) ? CLONE_FOLDERS.map((folder) => join(dataDir, folder)) : [dataDir],
  };
};

// `asdf exec` puts the version sandwright runs on before the shims, which would override the project's pin.
export const sandboxPath = (input: VersionManagerInput): string => {
  const { dataDir, entries, onPath } = asdfOnPath(input);
  if (!onPath) {
    return input.env.PATH ?? '';
  }
  const installs = join(dataDir, ASDF.installs) + sep;
  return entries.filter((entry) => !entry.startsWith(installs)).join(delimiter);
};
