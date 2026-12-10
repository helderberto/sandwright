import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, join } from 'node:path';
import { refusalOf } from '#/sandbox';
import { agentInstall } from './agent-install.ts';
import { pathMounts, type Tools } from './run-spec.ts';

const holdsGit = (path: string) => existsSync(join(path, '.git'));

const refusal = (path: string) => refusalOf({ path, home: homedir(), holdsGit });

// The toolchain from the host's PATH, plus the agent's binary, its install folder and its interpreter.
export const hostTools = ({ path, agentBin }: { path: string; agentBin: string }): Tools => {
  const entries = path.split(delimiter).filter((entry) => existsSync(entry));
  const onPath = pathMounts({ entries, refusal });
  const install = agentInstall({ agentBin, entries, refusal });
  return {
    readOnly: [
      ...onPath.readOnly,
      ...install.readOnly.filter((folder) => !onPath.readOnly.includes(folder)),
    ],
    pathDirs: onPath.pathDirs,
    links: install.links,
  };
};
