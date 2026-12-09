import { existsSync } from 'node:fs';
import { realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { refusalOf } from '#/sandbox';
import { pathMounts, type Tools } from './run-spec.ts';

const holdsGit = (path: string) => existsSync(join(path, '.git'));

const refusal = (path: string) => refusalOf({ path, home: homedir(), holdsGit });

// Where a binary really lives, past the symlinks of a version manager or a package folder.
const realFolderOf = ({ bin, entries }: { bin: string; entries: readonly string[] }) => {
  const found = entries.map((entry) => join(entry, bin)).find((path) => existsSync(path));
  return found === undefined ? [] : [dirname(realpathSync(found))];
};

// The toolchain from the host's PATH, plus the folder the agent's binary resolves to.
export const hostTools = ({ path, agentBin }: { path: string; agentBin: string }): Tools => {
  const entries = path.split(delimiter).filter((entry) => existsSync(entry));
  const onPath = pathMounts({ entries, refusal });
  const real = realFolderOf({ bin: agentBin, entries }).filter(
    (folder) => refusal(folder) === null && !onPath.readOnly.includes(folder),
  );
  return { readOnly: [...onPath.readOnly, ...real], pathDirs: onPath.pathDirs };
};
