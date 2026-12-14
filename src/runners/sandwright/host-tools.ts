import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, join } from 'node:path';
import { refusalOf } from '#/sandbox';
import { agentInstall } from './agent-install.ts';
import { pathMounts, type Tools } from './run-spec.ts';

const holdsGit = (path: string) => existsSync(join(path, '.git'));

const refusal = (path: string) => refusalOf({ path, home: homedir(), holdsGit });

// The toolchain from the host's PATH, plus each agent's binary, its install folder and its interpreter.
export const hostTools = ({
  path,
  agentBins,
}: {
  path: string;
  agentBins: readonly string[];
}): Tools => {
  const entries = path.split(delimiter).filter((entry) => existsSync(entry));
  const onPath = pathMounts({ entries, refusal });
  const installs = agentBins.map((agentBin) => agentInstall({ agentBin, entries, refusal }));
  const readOnly = [...new Set(installs.flatMap((install) => install.readOnly))];
  const links = installs
    .flatMap((install) => install.links)
    .filter((link, i, all) => all.findIndex(({ name }) => name === link.name) === i);
  return {
    readOnly: [
      ...onPath.readOnly,
      ...readOnly.filter((folder) => !onPath.readOnly.includes(folder)),
    ],
    pathDirs: onPath.pathDirs,
    links,
  };
};
