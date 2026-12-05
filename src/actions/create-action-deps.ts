import { existsSync } from 'node:fs';
import { createExec, createHostGit } from '#/exec';
import { readRunRecord, readRunRecords, removeRunRecord } from '#/run-state';
import { writeStopRequest } from './control.ts';
import { isSandwrightRun } from './is-sandwright-run.ts';
import { spawnRun } from './spawn-run.ts';
import { releaseStartLock, startLockPath, takeStartLock } from './start-lock.ts';
import type { ActionDeps } from './types.ts';

const ps = createExec({ bin: 'ps', cwd: '/' });

const isSandwrightProcess = async (pid: number) =>
  ps(['-p', String(pid), '-o', 'command=']).then(isSandwrightRun, () => false);

// The real machine: run records, control requests, git, ps and process signals.
export const createActionDeps = ({
  runsDir,
  controlDir,
  logsDir,
}: {
  runsDir: string;
  controlDir: string;
  logsDir: string;
}): ActionDeps => ({
  logsDir,
  readRecord: (id) => readRunRecord({ dir: runsDir, id }),
  readRecords: () => readRunRecords({ dir: runsDir }),
  removeRecord: (id) => removeRunRecord({ dir: runsDir, id }),
  requestStop: (id) => writeStopRequest({ dir: controlDir, runId: id, now: new Date() }),
  isSandwrightProcess,
  interrupt: (pid) => {
    process.kill(pid, 'SIGINT');
  },
  git: createHostGit,
  spawnRun,
  lockStart: async (runId) => {
    const path = startLockPath({ dir: controlDir, runId });
    return (await takeStartLock({ path, now: new Date() })) ? path : null;
  },
  unlockStart: releaseStartLock,
  fileExists: existsSync,
  now: () => new Date(),
});
