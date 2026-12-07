import { stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { readRunLog } from '#/dashboard';
import { createHostGit } from '#/exec';
import { parseMcpArgs, serveStdio, type McpDeps } from '#/mcp';
import { readRunRecords } from '#/run-state';
import { readSkill } from '#/skill';
import { machineSecrets } from './agent-secrets.ts';
import { MACHINE_PATHS } from './constants.ts';
import { machineDoctor } from './doctor-command.ts';
import { packageVersion } from './package-version.ts';

const isDirectory = (path: string) =>
  stat(path).then(
    (info) => info.isDirectory(),
    () => false,
  );

const machineDeps = (cwd: string): McpDeps => ({
  readRuns: () => readRunRecords({ dir: MACHINE_PATHS.runsDir }),
  readLog: ({ logPath, count, secrets }) =>
    readRunLog({ logPath, logsDir: MACHINE_PATHS.logsDir, count, secrets }),
  isDirectory,
  git: createHostGit,
  readSecrets: machineSecrets,
  doctor: (repo) => machineDoctor({ repo: repo === null ? null : resolve(cwd, repo), cwd }),
});

// stdout carries the protocol: everything for people goes to stderr.
export const mcpCommand = async (argv: string[]) => {
  parseMcpArgs(argv);
  console.error('sandwright mcp: read-only MCP server on stdio. Close stdin to stop.');
  await serveStdio({
    deps: machineDeps(process.cwd()),
    version: await packageVersion(),
    skill: await readSkill(),
  });
  return 0;
};
