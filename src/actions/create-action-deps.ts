import { existsSync } from 'node:fs';
import { createExec } from '#/issues';
import { readRunRecord, readRunRecords, removeRunRecord } from '#/run-state';
import { writeStopRequest } from './control.ts';
import { isSandwrightRun } from './is-sandwright-run.ts';
import { spawnRun } from './spawn-run.ts';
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
  git: (repo) => createExec({ bin: 'git', cwd: repo }),
  spawnRun,
  fileExists: existsSync,
  now: () => new Date(),
});
