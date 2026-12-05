import { stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { readRunLog } from '#/dashboard';
import { createExec } from '#/issues';
import { parseMcpArgs, serveStdio, type McpDeps } from '#/mcp';
import { readRunRecords } from '#/run-state';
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
  readLog: ({ logPath, count }) => readRunLog({ logPath, logsDir: MACHINE_PATHS.logsDir, count }),
  isDirectory,
  git: (repo) => createExec({ bin: 'git', cwd: repo }),
  doctor: (repo) => machineDoctor({ repo: repo === null ? null : resolve(cwd, repo), cwd }),
});

// stdout carries the protocol: everything for people goes to stderr.
export const mcpCommand = async (argv: string[]) => {
  parseMcpArgs(argv);
  console.error('sandwright mcp: read-only MCP server on stdio. Close stdin to stop.');
  await serveStdio({ deps: machineDeps(process.cwd()), version: await packageVersion() });
  return 0;
};
