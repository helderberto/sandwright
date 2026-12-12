import { stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { continueRun, discardRun, retryRun, stopBatch, stopRun } from '#/actions';
import { readRunLog } from '#/dashboard';
import { createExec, createHostGit } from '#/exec';
import { closedIssuesIn } from '#/issues';
import { parseMcpArgs, serveStdio, type McpActions, type McpDeps } from '#/mcp';
import { readRunRecords } from '#/run-state';
import { readSkill } from '#/skill';
import { actionDeps } from './action-deps.ts';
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
  readClosedIssues: (repos) =>
    closedIssuesIn({ repos, gh: (repo) => createExec({ bin: 'gh', cwd: repo }) }),
  doctor: (repo) => machineDoctor({ repo: repo === null ? null : resolve(cwd, repo), cwd }),
});

const machineActions = (): McpActions => {
  const deps = actionDeps();
  return {
    stopRun: (input) => stopRun(input, deps),
    stopBatch: (input) => stopBatch(input, deps),
    retryRun: (input) => retryRun(input, deps),
    continueRun: (input) => continueRun(input, deps),
    discardRun: (input) => discardRun(input, deps),
  };
};

// stdout carries the protocol: everything for people goes to stderr.
export const mcpCommand = async (argv: string[]) => {
  const { allowActions } = parseMcpArgs(argv);
  console.error(
    `sandwright mcp: ${allowActions ? 'MCP server with write tools' : 'read-only MCP server'} on stdio. Close stdin to stop.`,
  );
  await serveStdio({
    deps: machineDeps(process.cwd()),
    version: await packageVersion(),
    skill: await readSkill(),
    actions: allowActions ? machineActions() : null,
  });
  return 0;
};
